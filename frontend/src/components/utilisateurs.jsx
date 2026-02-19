import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const Utilisateurs = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("tous");
  const [filterStatut, setFilterStatut] = useState("tous");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // Données des utilisateurs
  const [utilisateurs, setUtilisateurs] = useState([]);
  
  // Statistiques
  const [stats, setStats] = useState({
    total: 0,
    actifs: 0,
    medecins: 0,
    infirmiers: 0,
    admins: 0,
    enAttente: 0,
    patientsTotal: 0
  });

  // Nouvel utilisateur
  const [newUser, setNewUser] = useState({
    nom: "",
    prenom: "",
    email: "",
    role: "medecin",
    specialite: "",
    hopital: "",
    telephone: "",
    matricule: "",
    password: "",
    permissions: []
  });

  // Hôpitaux disponibles
  const hopitaux = [
    "Hôpital Général de Yaoundé",
    "Hôpital Central de Yaoundé",
    "Hôpital Laquintinie de Douala",
    "Hôpital Général de Douala",
    "CHU de Yaoundé",
    "CHU de Douala",
    "Centre Médical de la Caisse",
    "Clinique de la Cathédrale",
    "Centre Hospitalier d'Essos",
    "Hôpital Protestant de Ngaoundéré",
    "CFPD-ISGD",
    "Autre établissement"
  ];

  // Spécialités
  const specialites = [
    "Endocrinologie-Diabétologie",
    "Médecine Générale",
    "Médecine Interne",
    "Cardiologie",
    "Néphrologie",
    "Infirmier(ère) Diplômé(e)",
    "Infirmier(ère) Spécialisé(e)",
    "Administration Système",
    "Autre"
  ];

  // Permissions disponibles
  const permissionsList = [
    { id: "voir_patients", label: "Voir patients", description: "Accès en lecture aux dossiers patients" },
    { id: "saisir_donnees", label: "Saisir données", description: "Ajouter/modifier données patients" },
    { id: "editer_patients", label: "Éditer patients", description: "Créer/modifier dossiers patients" },
    { id: "generer_rapports", label: "Générer rapports", description: "Créer rapports médicaux" },
    { id: "evaluer_risques", label: "Évaluer risques", description: "Utiliser module IA d'évaluation" },
    { id: "gerer_alertes", label: "Gérer alertes", description: "Gérer système d'alertes" },
    { id: "gerer_utilisateurs", label: "Gérer utilisateurs", description: "Administrer comptes utilisateurs" },
    { id: "config_systeme", label: "Configurer système", description: "Modifier paramètres système" }
  ];

  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
    
    if (!user) {
      navigate('/connexion');
      return;
    }
    
    // Vérifier que l'utilisateur est admin
    if (user.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    
    fetchUtilisateurs();
  }, []);

  const fetchUtilisateurs = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = {};
      if (filterRole !== "tous") params.role = filterRole;
      if (filterStatut !== "tous") params.status = filterStatut;
      if (searchTerm) params.search = searchTerm;
      
      const response = await api.get('/admin/users', { params });
      const data = response.data;
      
      const users = data.users || [];
      
      // Transformer les données pour l'affichage
      const formattedUsers = users.map(user => ({
        id: user.id_utilisateur,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role === "medecin" ? "Médecin" : 
              user.role === "infirmier" ? "Infirmier" : "Administrateur",
        roleCode: user.role,
        specialite: user.specialite_nom || "Non spécifiée",
        hopital: user.etablissement || "Non renseigné",
        matricule: user.matricule,
        statut: user.statut === "actif" ? "Actif" : 
                user.statut === "inactif" ? "Inactif" : "En attente",
        derniereConnexion: user.derniere_connexion ? 
                           new Date(user.derniere_connexion).toLocaleString('fr-FR') : "Jamais",
        dateCreation: user.date_creation ? 
                      new Date(user.date_creation).toLocaleDateString('fr-FR') : "N/A",
        telephone: user.telephone || "Non renseigné",
        patientsAssignes: user.patients_assignes || 0,
        permissions: user.permissions || []
      }));
      
      setUtilisateurs(formattedUsers);
      
      // Calculer les stats
      const total = formattedUsers.length;
      const actifs = formattedUsers.filter(u => u.statut === "Actif").length;
      const medecins = formattedUsers.filter(u => u.role === "Médecin").length;
      const infirmiers = formattedUsers.filter(u => u.role === "Infirmier").length;
      const admins = formattedUsers.filter(u => u.role === "Administrateur").length;
      const enAttente = formattedUsers.filter(u => u.statut === "En attente").length;
      const patientsTotal = formattedUsers.reduce((sum, u) => sum + u.patientsAssignes, 0);
      
      setStats({ total, actifs, medecins, infirmiers, admins, enAttente, patientsTotal });
      
    } catch (err) {
      console.error("Erreur chargement utilisateurs:", err);
      setError("Impossible de charger la liste des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les utilisateurs (re-filtrage après fetch)
  const filteredUsers = utilisateurs.filter(user => {
    const fullName = `${user.prenom} ${user.nom}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                         user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.matricule.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "tous" || user.roleCode === filterRole;
    const matchesStatut = filterStatut === "tous" || 
                          (filterStatut === "actif" && user.statut === "Actif") ||
                          (filterStatut === "inactif" && user.statut === "Inactif") ||
                          (filterStatut === "en_attente" && user.statut === "En attente");
    return matchesSearch && matchesRole && matchesStatut;
  });

  // Obtenir couleur du rôle
  const getRoleColor = (role) => {
    switch(role) {
      case "Médecin": return "bg-blue-100 text-blue-700";
      case "Infirmier": return "bg-emerald-100 text-emerald-700";
      case "Administrateur": return "bg-purple-100 text-purple-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  // Obtenir couleur du statut
  const getStatusColor = (statut) => {
    switch(statut) {
      case "Actif": return "bg-green-100 text-green-700";
      case "Inactif": return "bg-red-100 text-red-700";
      case "En attente": return "bg-yellow-100 text-yellow-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  // Gestion sélection multiple
  const toggleUserSelection = (id) => {
    setSelectedUsers(prev =>
      prev.includes(id)
        ? prev.filter(userId => userId !== id)
        : [...prev, id]
    );
  };

  const selectAllUsers = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(u => u.id));
    }
  };

  // Actions sur utilisateur
  const toggleUserStatus = async (id) => {
    try {
      const user = utilisateurs.find(u => u.id === id);
      const newStatus = user.statut === "Actif" ? "inactif" : "actif";
      
      await api.post(`/admin/users/${id}/toggle-status`);
      
      setUtilisateurs(prev => prev.map(user => 
        user.id === id 
          ? { ...user, statut: user.statut === "Actif" ? "Inactif" : "Actif" }
          : user
      ));
      
      // Mettre à jour les stats
      fetchUtilisateurs();
      
    } catch (err) {
      console.error("Erreur changement statut:", err);
      alert("Erreur lors du changement de statut");
    }
  };

  const resetPassword = async (id) => {
    const user = utilisateurs.find(u => u.id === id);
    if (window.confirm(`Réinitialiser le mot de passe de ${user.prenom} ${user.nom} ?`)) {
      try {
        const response = await api.post(`/admin/users/${id}/reset-password`);
        alert(`Mot de passe réinitialisé avec succès ! Nouveau mot de passe: ${response.data.temporary_password}`);
      } catch (err) {
        console.error("Erreur réinitialisation mot de passe:", err);
        alert("Erreur lors de la réinitialisation du mot de passe");
      }
    }
  };

  const deleteUser = async (id) => {
    const user = utilisateurs.find(u => u.id === id);
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${user.prenom} ${user.nom} ?`)) {
      try {
        await api.delete(`/admin/users/${id}`);
        setUtilisateurs(prev => prev.filter(u => u.id !== id));
        fetchUtilisateurs();
      } catch (err) {
        console.error("Erreur suppression utilisateur:", err);
        alert("Erreur lors de la suppression de l'utilisateur");
      }
    }
  };

  const editUser = (user) => {
    setSelectedUser(user);
    setNewUser({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      role: user.roleCode,
      specialite: user.specialite,
      hopital: user.hopital,
      telephone: user.telephone,
      matricule: user.matricule,
      password: "",
      permissions: user.permissions
    });
    setShowEditModal(true);
  };

  // Créer nouvel utilisateur
  const handleAddUser = async () => {
    try {
      const userData = {
        nom: newUser.nom,
        prenom: newUser.prenom,
        email: newUser.email,
        role: newUser.role,
        telephone: newUser.telephone,
        etablissement: newUser.hopital,
        specialite: newUser.specialite,
        matricule: newUser.matricule || undefined,
        password: newUser.password || undefined,
        permissions: newUser.permissions
      };
      
      const response = await api.post('/admin/users', userData);
      const newUserData = response.data.user;
      
      // Recharger la liste
      await fetchUtilisateurs();
      
      setShowAddModal(false);
      setNewUser({
        nom: "",
        prenom: "",
        email: "",
        role: "medecin",
        specialite: "",
        hopital: "",
        telephone: "",
        matricule: "",
        password: "",
        permissions: []
      });
      
      alert(`Utilisateur ${newUser.prenom} ${newUser.nom} créé avec succès !`);
      
    } catch (err) {
      console.error("Erreur création utilisateur:", err);
      alert(err.response?.data?.error || "Erreur lors de la création de l'utilisateur");
    }
  };

  // Mettre à jour utilisateur
  const handleUpdateUser = async () => {
    try {
      const userData = {
        nom: newUser.nom,
        prenom: newUser.prenom,
        email: newUser.email,
        role: newUser.role,
        telephone: newUser.telephone,
        etablissement: newUser.hopital,
        specialite: newUser.specialite,
        matricule: newUser.matricule || undefined,
        permissions: newUser.permissions
      };
      
      await api.put(`/admin/users/${selectedUser.id}`, userData);
      
      // Recharger la liste
      await fetchUtilisateurs();
      
      setShowEditModal(false);
      alert(`Utilisateur ${newUser.prenom} ${newUser.nom} mis à jour avec succès !`);
      
    } catch (err) {
      console.error("Erreur mise à jour utilisateur:", err);
      alert(err.response?.data?.error || "Erreur lors de la mise à jour de l'utilisateur");
    }
  };

  // Actions groupées
  const activateSelectedUsers = async () => {
    if (selectedUsers.length === 0) {
      alert("Veuillez sélectionner au moins un utilisateur");
      return;
    }
    
    try {
      await Promise.all(selectedUsers.map(id => 
        api.post(`/admin/users/${id}/toggle-status`)
      ));
      
      await fetchUtilisateurs();
      setSelectedUsers([]);
      alert(`${selectedUsers.length} utilisateur(s) activé(s)`);
      
    } catch (err) {
      console.error("Erreur activation multiple:", err);
      alert("Erreur lors de l'activation des utilisateurs");
    }
  };

  const deactivateSelectedUsers = async () => {
    if (selectedUsers.length === 0) {
      alert("Veuillez sélectionner au moins un utilisateur");
      return;
    }
    
    try {
      await Promise.all(selectedUsers.map(id => 
        api.post(`/admin/users/${id}/toggle-status`)
      ));
      
      await fetchUtilisateurs();
      setSelectedUsers([]);
      alert(`${selectedUsers.length} utilisateur(s) désactivé(s)`);
      
    } catch (err) {
      console.error("Erreur désactivation multiple:", err);
      alert("Erreur lors de la désactivation des utilisateurs");
    }
  };

  // Exporter les utilisateurs
  const exportUsers = async () => {
    try {
      const response = await api.get('/admin/users/export', { responseType: 'blob' });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'utilisateurs_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
    } catch (err) {
      console.error("Erreur export:", err);
      alert("Erreur lors de l'export des utilisateurs");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement des utilisateurs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard" className="text-emerald-600 hover:text-emerald-700">
                <i className="fas fa-arrow-left"></i>
              </Link>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-heartbeat text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-emerald-800">DiabCare - Gestion des Utilisateurs</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">
                  {currentUser?.prenom?.charAt(0)}{currentUser?.nom?.charAt(0)}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium">Admin {currentUser?.nom}</p>
                <p className="text-xs text-gray-500">Administrateur</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Message d'erreur */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
              <p className="text-red-800">{error}</p>
              <button 
                onClick={() => setError(null)}
                className="ml-auto text-red-600 hover:text-red-800"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Bar */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-sm text-gray-600">Utilisateurs</p>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <p className="text-2xl font-bold text-emerald-600">{stats.actifs}</p>
              <p className="text-sm text-gray-600">Actifs</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{stats.medecins}</p>
              <p className="text-sm text-gray-600">Médecins</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{stats.infirmiers}</p>
              <p className="text-sm text-gray-600">Infirmiers</p>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-600">{stats.admins}</p>
              <p className="text-sm text-gray-600">Administrateurs</p>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <p className="text-2xl font-bold text-yellow-600">{stats.enAttente}</p>
              <p className="text-sm text-gray-600">En attente</p>
            </div>
            <div className="text-center p-3 bg-cyan-50 rounded-lg">
              <p className="text-2xl font-bold text-cyan-600">{stats.patientsTotal}</p>
              <p className="text-sm text-gray-600">Patients assignés</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Toolbar */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                <input
                  type="text"
                  placeholder="Rechercher par nom, email, matricule..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    fetchUtilisateurs();
                  }}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>

              <select
                value={filterRole}
                onChange={(e) => {
                  setFilterRole(e.target.value);
                  fetchUtilisateurs();
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="tous">Tous les rôles</option>
                <option value="medecin">Médecins</option>
                <option value="infirmier">Infirmiers</option>
                <option value="admin">Administrateurs</option>
              </select>

              <select
                value={filterStatut}
                onChange={(e) => {
                  setFilterStatut(e.target.value);
                  fetchUtilisateurs();
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="tous">Tous statuts</option>
                <option value="actif">Actifs</option>
                <option value="inactif">Inactifs</option>
                <option value="en_attente">En attente</option>
              </select>
            </div>

            <div className="flex space-x-3">
              {selectedUsers.length > 0 && (
                <div className="flex space-x-2">
                  <button
                    onClick={activateSelectedUsers}
                    className="flex items-center px-3 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm"
                  >
                    <i className="fas fa-check-circle mr-2"></i>
                    Activer ({selectedUsers.length})
                  </button>
                  <button
                    onClick={deactivateSelectedUsers}
                    className="flex items-center px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-sm"
                  >
                    <i className="fas fa-ban mr-2"></i>
                    Désactiver ({selectedUsers.length})
                  </button>
                  <button
                    onClick={() => setSelectedUsers([])}
                    className="flex items-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm"
                  >
                    <i className="fas fa-times mr-2"></i>
                    Annuler
                  </button>
                </div>
              )}
              
              <button 
                onClick={() => setShowAddModal(true)}
                className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700"
              >
                <i className="fas fa-user-plus mr-2"></i>
                Nouvel Utilisateur
              </button>
              
              <button 
                onClick={exportUsers}
                className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                <i className="fas fa-file-export mr-2"></i>
                Exporter
              </button>
            </div>
          </div>
        </div>

        {/* Tableau utilisateurs */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                      onChange={selectAllUsers}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rôle & Spécialité</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Établissement</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Activité</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patients</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(user.id)}
                          onChange={() => toggleUserSelection(user.id)}
                          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mr-3">
                            <span className="text-white font-bold">
                              {user.prenom.charAt(0)}{user.nom.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {user.prenom} {user.nom}
                            </div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                            <div className="text-sm text-gray-500">
                              <i className="fas fa-phone mr-1"></i>
                              {user.telephone}
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              Matricule: {user.matricule}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(user.role)}`}>
                          {user.role}
                        </span>
                        <div className="text-sm text-gray-600 mt-1">{user.specialite}</div>
                        <div className="text-xs text-gray-500 mt-2">
                          <i className="fas fa-calendar-alt mr-1"></i>
                          Créé: {user.dateCreation}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <p className="font-medium">{user.hopital}</p>
                          <p className="text-gray-600 text-sm">
                            {user.permissions.length} permission(s)
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(user.statut)}`}>
                          {user.statut}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <div className="font-medium">{user.derniereConnexion}</div>
                          {user.derniereConnexion !== "Jamais" && (
                            <div className="text-gray-500 text-xs">Dernière activité</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-center">
                          <p className="text-2xl font-bold">{user.patientsAssignes}</p>
                          <p className="text-sm text-gray-500">patients</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => editUser(user)}
                            className="text-blue-600 hover:text-blue-800"
                            title="Modifier"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            onClick={() => resetPassword(user.id)}
                            className="text-amber-600 hover:text-amber-800"
                            title="Réinitialiser mot de passe"
                          >
                            <i className="fas fa-key"></i>
                          </button>
                          <button
                            onClick={() => toggleUserStatus(user.id)}
                            className={user.statut === "Actif" ? "text-red-600 hover:text-red-800" : "text-green-600 hover:text-green-800"}
                            title={user.statut === "Actif" ? "Désactiver" : "Activer"}
                          >
                            <i className={`fas fa-${user.statut === "Actif" ? "ban" : "check-circle"}`}></i>
                          </button>
                          <button
                            onClick={() => deleteUser(user.id)}
                            className="text-red-600 hover:text-red-800"
                            title="Supprimer"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                      <i className="fas fa-users text-4xl mb-4 text-gray-300"></i>
                      <p>Aucun utilisateur trouvé</p>
                      <p className="text-sm mt-2">Modifiez vos filtres ou créez un nouvel utilisateur</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-700">
                Affichage de <span className="font-medium">1</span> à <span className="font-medium">{filteredUsers.length}</span> sur{' '}
                <span className="font-medium">{stats.total}</span> utilisateurs
              </div>
              <div className="flex space-x-2">
                <button className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50">
                  Précédent
                </button>
                <button className="px-3 py-1 border border-gray-300 rounded text-sm bg-emerald-50 text-emerald-700 border-emerald-300">
                  1
                </button>
                <button className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50">
                  Suivant
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Distribution par rôle */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-4">Distribution par rôle</h3>
            <div className="space-y-4">
              {[
                { role: "Médecins", count: stats.medecins, color: "bg-blue-500", percent: stats.total > 0 ? (stats.medecins / stats.total) * 100 : 0 },
                { role: "Infirmiers", count: stats.infirmiers, color: "bg-emerald-500", percent: stats.total > 0 ? (stats.infirmiers / stats.total) * 100 : 0 },
                { role: "Administrateurs", count: stats.admins, color: "bg-purple-500", percent: stats.total > 0 ? (stats.admins / stats.total) * 100 : 0 },
              ].map((item, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">{item.role}</span>
                    <span className="text-sm font-bold">{item.count} ({item.percent.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`${item.color} h-2 rounded-full`}
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-4">Activité récente</h3>
            <div className="space-y-4">
              {utilisateurs
                .filter(u => u.derniereConnexion !== "Jamais")
                .sort((a, b) => new Date(b.derniereConnexion) - new Date(a.derniereConnexion))
                .slice(0, 4)
                .map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mr-3">
                        <span className="text-white text-xs font-bold">
                          {user.prenom.charAt(0)}{user.nom.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-sm">{user.prenom} {user.nom}</p>
                        <p className="text-xs text-gray-500">{user.role}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{user.derniereConnexion}</p>
                      <p className="text-xs text-gray-500">Dernière connexion</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </main>

      {/* Modal Ajouter utilisateur */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Ajouter un nouvel utilisateur</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={newUser.nom}
                    onChange={(e) => setNewUser({...newUser, nom: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Ndongo"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    value={newUser.prenom}
                    onChange={(e) => setNewUser({...newUser, prenom: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Jean"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email professionnel *
                  </label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="jean.ndongo@etablissement.cm"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone *
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                      +237
                    </span>
                    <input
                      type="tel"
                      value={newUser.telephone}
                      onChange={(e) => setNewUser({...newUser, telephone: e.target.value})}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="6XX XXX XXX"
                    />
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rôle *
                  </label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="medecin">Médecin</option>
                    <option value="infirmier">Infirmier</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spécialité/Fonction *
                  </label>
                  <select
                    value={newUser.specialite}
                    onChange={(e) => setNewUser({...newUser, specialite: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">Sélectionner</option>
                    {specialites.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Établissement *
                  </label>
                  <select
                    value={newUser.hopital}
                    onChange={(e) => setNewUser({...newUser, hopital: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">Sélectionner</option>
                    {hopitaux.map(hopital => (
                      <option key={hopital} value={hopital}>{hopital}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Matricule/N° d'ordre
                  </label>
                  <input
                    type="text"
                    value={newUser.matricule}
                    onChange={(e) => setNewUser({...newUser, matricule: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="MED-2024-XXXX"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mot de passe (optionnel)
                </label>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Laissez vide pour génération automatique"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Permissions
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {permissionsList.map((perm) => (
                    <label key={perm.id} className="flex items-start p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={newUser.permissions.includes(perm.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewUser({...newUser, permissions: [...newUser.permissions, perm.id]});
                          } else {
                            setNewUser({...newUser, permissions: newUser.permissions.filter(p => p !== perm.id)});
                          }
                        }}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <p className="font-medium text-sm">{perm.label}</p>
                        <p className="text-xs text-gray-500">{perm.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <i className="fas fa-info-circle text-blue-600 mr-3"></i>
                  <p className="text-sm text-gray-600">
                    Un email d'invitation sera envoyé à l'utilisateur avec ses identifiants de connexion et un mot de passe temporaire.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t flex space-x-3">
              <button 
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
              >
                Annuler
              </button>
              <button 
                onClick={handleAddUser}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700"
              >
                <i className="fas fa-user-plus mr-2"></i>
                Créer l'utilisateur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Modifier utilisateur */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Modifier l'utilisateur</h3>
              <button 
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Mêmes champs que le modal d'ajout mais sans le mot de passe */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={newUser.nom}
                    onChange={(e) => setNewUser({...newUser, nom: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    value={newUser.prenom}
                    onChange={(e) => setNewUser({...newUser, prenom: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email professionnel *
                  </label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone *
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                      +237
                    </span>
                    <input
                      type="tel"
                      value={newUser.telephone}
                      onChange={(e) => setNewUser({...newUser, telephone: e.target.value})}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rôle *
                  </label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="medecin">Médecin</option>
                    <option value="infirmier">Infirmier</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spécialité/Fonction *
                  </label>
                  <select
                    value={newUser.specialite}
                    onChange={(e) => setNewUser({...newUser, specialite: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">Sélectionner</option>
                    {specialites.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Établissement *
                  </label>
                  <select
                    value={newUser.hopital}
                    onChange={(e) => setNewUser({...newUser, hopital: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">Sélectionner</option>
                    {hopitaux.map(hopital => (
                      <option key={hopital} value={hopital}>{hopital}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Matricule/N° d'ordre
                  </label>
                  <input
                    type="text"
                    value={newUser.matricule}
                    onChange={(e) => setNewUser({...newUser, matricule: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Permissions
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {permissionsList.map((perm) => (
                    <label key={perm.id} className="flex items-start p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={newUser.permissions.includes(perm.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewUser({...newUser, permissions: [...newUser.permissions, perm.id]});
                          } else {
                            setNewUser({...newUser, permissions: newUser.permissions.filter(p => p !== perm.id)});
                          }
                        }}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <p className="font-medium text-sm">{perm.label}</p>
                        <p className="text-xs text-gray-500">{perm.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t flex space-x-3">
              <button 
                onClick={() => setShowEditModal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
              >
                Annuler
              </button>
              <button 
                onClick={handleUpdateUser}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700"
              >
                <i className="fas fa-save mr-2"></i>
                Mettre à jour
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Utilisateurs;