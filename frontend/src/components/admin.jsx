import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from '../components/Connexion';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("utilisateurs");
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("tous");
  const [filterStatus, setFilterStatus] = useState("tous");
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // États pour les données
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalPatients: 0,
    pendingRequests: 0
  });

  // État pour l'entraînement IA
  const [trainingStatus, setTrainingStatus] = useState({
    isTraining: false,
    progress: 0,
    accuracy: 87,
    status: "ready",
    lastTrained: "15/03/2024, 09:30"
  });

  // Formulaire utilisateur
  const [userForm, setUserForm] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    role: "medecin",
    specialite: "",
    hopital: "",
    matricule: "",
    statut: "actif",
    dateEmbauche: "",
    password: ""
  });

  // Statistiques IA
  const [iaStats, setIaStats] = useState({
    totalPatients: 0,
    patientsForTraining: 0,
    currentAccuracy: 87,
    targetAccuracy: 90,
    lastImprovement: "+2%"
  });

  // Vérifier l'authentification admin
  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    if (currentUser.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    
    fetchAllData();
  }, []);

  // Recharger les données quand les filtres changent
  useEffect(() => {
    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [filterRole, filterStatus, searchTerm]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchUsers(),
        fetchNotifications(),
        fetchStats(),
        fetchIAStats()
      ]);
    } catch (err) {
      console.error("Erreur chargement données admin:", err);
      setError("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const params = {
        role: filterRole !== "tous" ? filterRole : undefined,
        status: filterStatus !== "tous" ? filterStatus : undefined,
        search: searchTerm || undefined
      };
      
      const response = await api.get('/admin/users', { params });
      const data = response.data;
      
      const formattedUsers = (data.users || []).map(user => ({
        id: user.id_utilisateur,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone || "+237 6XX XXX XXX",
        role: user.role,
        roleLabel: user.role === "medecin" ? "Médecin" : 
                    user.role === "infirmier" ? "Infirmier" : "Administrateur",
        specialite: user.specialite_nom || "",
        hopital: user.etablissement || "",
        matricule: user.matricule,
        dateEmbauche: user.date_embauche ? new Date(user.date_embauche).toLocaleDateString('fr-FR') : "",
        statut: user.statut,
        derniereConnexion: user.derniere_connexion ? 
                          new Date(user.derniere_connexion).toLocaleString('fr-FR') : "Jamais",
        patientsAssignes: user.patients_assignes || 0
      }));
      
      setUsers(formattedUsers);
      
    } catch (err) {
      console.error("Erreur chargement utilisateurs:", err);
      setError("Impossible de charger les utilisateurs");
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/admin/demandes?statut=en_attente');
      const demandes = response.data.demandes || [];
      
      const formattedNotifications = demandes.map(d => ({
        id: d.id_demande,
        type: "demande_compte",
        nom: d.nom,
        prenom: d.prenom,
        email: d.email,
        telephone: d.telephone,
        hopital: d.hopital,
        specialite: d.specialite,
        role: d.role,
        roleLabel: d.role === "medecin" ? "Médecin" : 
                   d.role === "infirmier" ? "Infirmier" : "Administrateur",
        matricule: d.matricule,
        date: d.date_demande,
        lu: false,
        statut: d.statut
      }));
      
      setNotifications(formattedNotifications);
      
    } catch (err) {
      console.error("Erreur chargement notifications:", err);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/system/stats');
      const data = response.data;
      
      setStats({
        totalUsers: data.total_users || 0,
        activeUsers: data.active_users || 0,
        totalPatients: data.total_patients || 0,
        pendingRequests: data.pending_demandes || 0
      });
      
    } catch (err) {
      console.error("Erreur chargement stats:", err);
    }
  };

  const fetchIAStats = async () => {
    try {
      const response = await api.get('/ai/health');
      const data = response.data;
      
      // Récupérer la config IA
      const configResponse = await api.get('/ai/config');
      const config = configResponse.data;
      
      setIaStats({
        totalPatients: stats.totalPatients || 156,
        patientsForTraining: Math.floor((stats.totalPatients || 156) * 0.9),
        currentAccuracy: config.accuracy || 87,
        targetAccuracy: 90,
        lastImprovement: "+2%"
      });
      
      setTrainingStatus(prev => ({
        ...prev,
        accuracy: config.accuracy || 87
      }));
      
    } catch (err) {
      console.error("Erreur chargement stats IA:", err);
    }
  };

  // Calculer les notifications non lues
  const unreadNotifications = notifications.filter(n => !n.lu).length;
  const demandesEnAttente = notifications.length;

  // Fonction pour marquer une notification comme lue
  const markAsRead = (id) => {
    setNotifications(notifications.map(notif => 
      notif.id === id ? { ...notif, lu: true } : notif
    ));
  };

  // Fonction pour approuver une demande
  const approveDemande = async (demande) => {
    try {
      const response = await api.post(`/admin/demandes/${demande.id}/approve`);
      const newUser = response.data.user;
      
      // Recharger les listes
      await fetchUsers();
      await fetchNotifications();
      await fetchStats();
      
      setShowNotifications(false);
      alert(`Demande approuvée ! ${demande.prenom} ${demande.nom} a été ajouté aux utilisateurs.`);
      
    } catch (err) {
      console.error("Erreur approbation:", err);
      alert("Erreur lors de l'approbation de la demande");
    }
  };

  // Fonction pour rejeter une demande
  const rejectDemande = async (id) => {
    const motif = prompt("Motif du rejet (optionnel):");
    
    try {
      await api.post(`/admin/demandes/${id}/reject`, { motif });
      
      await fetchNotifications();
      setShowNotifications(false);
      alert("Demande rejetée.");
      
    } catch (err) {
      console.error("Erreur rejet:", err);
      alert("Erreur lors du rejet de la demande");
    }
  };

  // Fonction pour démarrer l'entraînement IA
  const startTraining = async () => {
    if (trainingStatus.isTraining) return;
    
    try {
      const response = await api.post('/ai/training/start');
      
      setTrainingStatus({
        isTraining: true,
        progress: 0,
        accuracy: iaStats.currentAccuracy,
        status: "training",
        lastTrained: new Date().toLocaleString('fr-FR')
      });

      // Simuler la progression (en vrai, utiliser WebSocket)
      const interval = setInterval(() => {
        setTrainingStatus(prev => {
          const newProgress = prev.progress + 2;
          
          if (newProgress >= 100) {
            clearInterval(interval);
            fetchIAStats(); // Recharger les stats
            return {
              isTraining: false,
              progress: 100,
              accuracy: prev.accuracy + 1.5,
              status: "completed",
              lastTrained: new Date().toLocaleString('fr-FR')
            };
          }
          
          return {
            ...prev,
            progress: newProgress,
            accuracy: prev.accuracy + 0.03,
            status: "training"
          };
        });
      }, 100);
      
    } catch (err) {
      console.error("Erreur démarrage entraînement:", err);
      alert("Erreur lors du démarrage de l'entraînement");
    }
  };

  // Fonction pour valider le modèle
  const validateModel = async () => {
    setTrainingStatus(prev => ({
      ...prev,
      status: "validating"
    }));

    try {
      await api.post('/ai/model/validate');
      
      await fetchIAStats();
      
      setTrainingStatus(prev => ({
        ...prev,
        status: "ready"
      }));
      
      alert(`Modèle validé ! Nouvelle précision: ${trainingStatus.accuracy.toFixed(1)}%`);
      
    } catch (err) {
      console.error("Erreur validation:", err);
      alert("Erreur lors de la validation du modèle");
      setTrainingStatus(prev => ({ ...prev, status: "ready" }));
    }
  };

  // Filtrer les utilisateurs
  const filteredUsers = users.filter(user => {
    const fullName = `${user.prenom} ${user.nom}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                         user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.matricule.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "tous" || user.role === filterRole;
    const matchesStatus = filterStatus === "tous" || user.statut === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  // Obtenir la couleur du rôle
  const getRoleColor = (role) => {
    switch(role) {
      case "medecin": return "bg-blue-100 text-blue-700";
      case "infirmier": return "bg-emerald-100 text-emerald-700";
      case "admin": return "bg-purple-100 text-purple-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  // Obtenir la couleur du statut
  const getStatusColor = (status) => {
    return status === "actif" 
      ? "bg-green-100 text-green-700"
      : "bg-red-100 text-red-700";
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");
    navigate("/connexion");
  };

  // Ouvrir modal pour créer/modifier
  const openModal = (user = null) => {
    if (user) {
      setSelectedUser(user);
      setIsEditing(true);
      setUserForm({
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone.replace('+237 ', ''),
        role: user.role,
        specialite: user.specialite,
        hopital: user.hopital,
        matricule: user.matricule,
        statut: user.statut,
        dateEmbauche: user.dateEmbauche,
        password: ""
      });
    } else {
      setSelectedUser(null);
      setIsEditing(false);
      setUserForm({
        nom: "",
        prenom: "",
        email: "",
        telephone: "",
        role: "medecin",
        specialite: "",
        hopital: "",
        matricule: "",
        statut: "actif",
        dateEmbauche: new Date().toLocaleDateString('fr-FR'),
        password: ""
      });
    }
    setShowModal(true);
  };

  // Gérer le formulaire
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setUserForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Créer un utilisateur
  const createUser = async () => {
    if (!userForm.nom || !userForm.prenom || !userForm.email || !userForm.telephone) {
      alert("Veuillez remplir les champs obligatoires");
      return;
    }

    setLoading(true);
    
    try {
      const userData = {
        nom: userForm.nom,
        prenom: userForm.prenom,
        email: userForm.email,
        telephone: userForm.telephone,
        role: userForm.role,
        specialite: userForm.specialite,
        etablissement: userForm.hopital,
        matricule: userForm.matricule || undefined,
        password: userForm.password || undefined,
        date_embauche: userForm.dateEmbauche
      };
      
      const response = await api.post('/admin/users', userData);
      
      await fetchUsers();
      await fetchStats();
      
      setShowModal(false);
      alert(isEditing ? "Utilisateur mis à jour avec succès !" : "Utilisateur créé avec succès !");
      
    } catch (err) {
      console.error("Erreur sauvegarde utilisateur:", err);
      alert(err.response?.data?.error || "Erreur lors de la sauvegarde");
    } finally {
      setLoading(false);
    }
  };

  // Mettre à jour un utilisateur
  const updateUser = async () => {
    if (!userForm.nom || !userForm.prenom || !userForm.email || !userForm.telephone) {
      alert("Veuillez remplir les champs obligatoires");
      return;
    }

    setLoading(true);
    
    try {
      const userData = {
        nom: userForm.nom,
        prenom: userForm.prenom,
        email: userForm.email,
        telephone: userForm.telephone,
        role: userForm.role,
        specialite: userForm.specialite,
        etablissement: userForm.hopital,
        matricule: userForm.matricule || undefined,
        statut: userForm.statut
      };
      
      await api.put(`/admin/users/${selectedUser.id}`, userData);
      
      await fetchUsers();
      
      setShowModal(false);
      alert("Utilisateur mis à jour avec succès !");
      
    } catch (err) {
      console.error("Erreur mise à jour utilisateur:", err);
      alert(err.response?.data?.error || "Erreur lors de la mise à jour");
    } finally {
      setLoading(false);
    }
  };

  // Changer le statut d'un utilisateur
  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      await api.post(`/admin/users/${userId}/toggle-status`);
      await fetchUsers();
    } catch (err) {
      console.error("Erreur changement statut:", err);
      alert("Erreur lors du changement de statut");
    }
  };

  // Réinitialiser le mot de passe
  const resetPassword = async (userId, email) => {
    if (window.confirm(`Réinitialiser le mot de passe pour ${email} ?`)) {
      try {
        const response = await api.post(`/admin/users/${userId}/reset-password`);
        alert(`Mot de passe réinitialisé ! Nouveau mot de passe: ${response.data.temporary_password}`);
      } catch (err) {
        console.error("Erreur réinitialisation:", err);
        alert("Erreur lors de la réinitialisation");
      }
    }
  };

  // Supprimer un utilisateur
  const deleteUser = async (userId, nom) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${nom} ?`)) {
      try {
        await api.delete(`/admin/users/${userId}`);
        await fetchUsers();
        await fetchStats();
      } catch (err) {
        console.error("Erreur suppression:", err);
        alert("Erreur lors de la suppression");
      }
    }
  };

  // Sauvegarder les paramètres système
  const saveSystemSettings = async () => {
    try {
      // Récupérer les valeurs des inputs
      const maintenance = document.getElementById('maintenance-mode')?.checked;
      const heureDebut = document.getElementById('heure-debut')?.value;
      const heureFin = document.getElementById('heure-fin')?.value;
      const retention = document.getElementById('data-retention')?.value;
      const deuxFA = document.getElementById('2fa')?.checked;
      const sessionDuration = document.getElementById('session-duration')?.value;
      const tentatives = document.getElementById('login-attempts')?.value;
      
      const settings = {
        maintenance_mode: maintenance,
        clinic_hours: { start: heureDebut, end: heureFin },
        data_retention_days: parseInt(retention),
        two_factor_auth: deuxFA,
        session_duration_minutes: parseInt(sessionDuration),
        max_login_attempts: parseInt(tentatives)
      };
      
      await api.put('/admin/system/settings', settings);
      alert("Paramètres sauvegardés avec succès !");
      
    } catch (err) {
      console.error("Erreur sauvegarde paramètres:", err);
      alert("Erreur lors de la sauvegarde des paramètres");
    }
  };

  // Sauvegarder la base de données
  const backupDatabase = async () => {
    if (window.confirm("Lancer une sauvegarde de la base de données ?")) {
      try {
        await api.post('/admin/system/backup');
        alert("Sauvegarde terminée avec succès !");
      } catch (err) {
        console.error("Erreur sauvegarde:", err);
        alert("Erreur lors de la sauvegarde");
      }
    }
  };

  // Purger les logs
  const purgeLogs = async () => {
    if (window.confirm("Supprimer tous les logs système ? Cette action est irréversible.")) {
      try {
        await api.delete('/admin/system/logs');
        alert("Logs purgés avec succès !");
      } catch (err) {
        console.error("Erreur purge logs:", err);
        alert("Erreur lors de la purge des logs");
      }
    }
  };

  if (loading && users.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-purple-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement du tableau de bord administrateur...</p>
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
                <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-shield-alt text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-purple-800">Administration DiabCare</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => openModal()}
                className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700"
              >
                <i className="fas fa-user-plus mr-2"></i>
                Nouvel Utilisateur
              </button>
              
              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-gray-600 hover:text-purple-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  <i className="fas fa-bell text-xl"></i>
                  {unreadNotifications > 0 && (
                    <span className="absolute top-0 right-0 transform translate-x-1/2 -translate-y-1/2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-200">
                      <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-gray-800">Demandes de comptes</h3>
                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                          {demandesEnAttente} en attente
                        </span>
                      </div>
                    </div>
                    
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            className={`p-4 border-b border-gray-100 hover:bg-gray-50 transition-all ${
                              !notif.lu ? 'bg-purple-50' : ''
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                                notif.role === "medecin" ? "bg-gradient-to-r from-blue-500 to-cyan-500" :
                                notif.role === "infirmier" ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                                "bg-gradient-to-r from-purple-500 to-indigo-500"
                              }`}>
                                <span className="text-white font-bold">
                                  {notif.prenom?.charAt(0)}{notif.nom?.charAt(0)}
                                </span>
                              </div>
                              <div className="flex-1">
                                <p className="text-sm">
                                  <span className="font-semibold text-gray-800">
                                    {notif.prenom} {notif.nom}
                                  </span>
                                  <span className="text-gray-600"> a demandé un compte </span>
                                  <span className="font-medium text-gray-700">
                                    ({notif.roleLabel})
                                  </span>
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  <i className="fas fa-hospital mr-1"></i>
                                  {notif.hopital} - {notif.specialite}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  <i className="fas fa-envelope mr-1"></i>
                                  {notif.email}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  <i className="fas fa-clock mr-1"></i>
                                  {new Date(notif.date).toLocaleString('fr-FR')}
                                </p>
                                
                                {notif.statut === "en_attente" && (
                                  <div className="flex space-x-2 mt-3">
                                    <button
                                      onClick={() => {
                                        approveDemande(notif);
                                      }}
                                      className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs rounded-lg hover:from-emerald-600 hover:to-teal-600"
                                    >
                                      <i className="fas fa-check mr-1"></i>
                                      Approuver
                                    </button>
                                    <button
                                      onClick={() => {
                                        rejectDemande(notif.id);
                                      }}
                                      className="flex-1 py-2 bg-red-100 text-red-700 text-xs rounded-lg hover:bg-red-200"
                                    >
                                      <i className="fas fa-times mr-1"></i>
                                      Rejeter
                                    </button>
                                  </div>
                                )}
                                
                                {notif.statut === "approuve" && (
                                  <span className="inline-block mt-2 px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">
                                    <i className="fas fa-check-circle mr-1"></i>
                                    Approuvé
                                  </span>
                                )}
                                
                                {notif.statut === "rejete" && (
                                  <span className="inline-block mt-2 px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                                    <i className="fas fa-times-circle mr-1"></i>
                                    Rejeté
                                  </span>
                                )}
                              </div>
                              {!notif.lu && (
                                <button 
                                  onClick={() => markAsRead(notif.id)}
                                  className="text-xs text-purple-600 hover:text-purple-800"
                                  title="Marquer comme lu"
                                >
                                  <i className="fas fa-circle text-purple-400 text-xs"></i>
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-gray-500">
                          <i className="fas fa-bell-slash text-4xl mb-3 text-gray-300"></i>
                          <p>Aucune demande de compte</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="p-3 border-t border-gray-200 text-center">
                      <button 
                        onClick={() => setNotifications(notifications.map(n => ({ ...n, lu: true })))}
                        className="text-sm text-purple-600 hover:text-purple-800"
                      >
                        Tout marquer comme lu
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold">
                    {user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}
                  </span>
                </div>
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Utilisateurs totaux</p>
                <p className="text-3xl font-bold mt-2">{stats.totalUsers}</p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-users text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Utilisateurs actifs</p>
                <p className="text-3xl font-bold mt-2">{stats.activeUsers}</p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-user-check text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Patients totaux</p>
                <p className="text-3xl font-bold mt-2">{stats.totalPatients}</p>
              </div>
              <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-hospital-user text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Précision IA</p>
                <p className="text-3xl font-bold mt-2">{trainingStatus.accuracy.toFixed(1)}%</p>
              </div>
              <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-brain text-white text-xl"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex space-x-1 bg-white rounded-lg shadow p-1">
            {["utilisateurs", "ia", "systeme"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-3 px-4 rounded-md font-medium ${
                  activeTab === tab
                    ? "bg-purple-50 text-purple-700"
                    : "text-gray-600 hover:text-purple-600"
                }`}
              >
                {tab === "utilisateurs" && "Gestion Utilisateurs"}
                {tab === "ia" && "Intelligence Artificielle"}
                {tab === "systeme" && "Configuration Système"}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          {/* Gestion Utilisateurs */}
          {activeTab === "utilisateurs" && (
            <div>
              {/* Toolbar */}
              <div className="p-6 border-b">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
                  {/* Recherche */}
                  <div className="flex-1 md:mr-4">
                    <div className="relative">
                      <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                      <input
                        type="text"
                        placeholder="Rechercher utilisateur..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      />
                    </div>
                  </div>

                  {/* Filtres */}
                  <div className="flex space-x-3">
                    <select
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="tous">Tous les rôles</option>
                      <option value="medecin">Médecins</option>
                      <option value="infirmier">Infirmiers</option>
                      <option value="admin">Administrateurs</option>
                    </select>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="tous">Tous statuts</option>
                      <option value="actif">Actifs</option>
                      <option value="inactif">Inactifs</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Tableau des utilisateurs */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Utilisateur
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rôle
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Établissement
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Statut
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Dernière connexion
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${
                                user.role === "medecin" ? "bg-gradient-to-r from-blue-500 to-cyan-500" :
                                user.role === "infirmier" ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                                "bg-gradient-to-r from-purple-500 to-indigo-500"
                              }`}>
                                <span className="text-white font-bold">
                                  {user.prenom?.charAt(0)}{user.nom?.charAt(0)}
                                </span>
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">
                                  {user.prenom} {user.nom}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {user.email}
                                </div>
                                <div className="text-xs text-gray-400">
                                  {user.matricule}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                              {user.roleLabel}
                            </span>
                            {user.specialite && (
                              <div className="text-xs text-gray-600 mt-1">{user.specialite}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {user.hopital}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(user.statut)}`}>
                              {user.statut === "actif" ? "Actif" : "Inactif"}
                            </span>
                            <div className="text-xs text-gray-500 mt-1">
                              Patients: {user.patientsAssignes}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.derniereConnexion}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => openModal(user)}
                                className="text-blue-600 hover:text-blue-900"
                                title="Modifier"
                              >
                                <i className="fas fa-edit"></i>
                              </button>
                              <button
                                onClick={() => toggleUserStatus(user.id, user.statut)}
                                className={`${
                                  user.statut === "actif" 
                                    ? "text-amber-600 hover:text-amber-900" 
                                    : "text-green-600 hover:text-green-900"
                                }`}
                                title={user.statut === "actif" ? "Désactiver" : "Activer"}
                              >
                                <i className={`fas fa-${user.statut === "actif" ? "ban" : "check"}`}></i>
                              </button>
                              <button
                                onClick={() => resetPassword(user.id, user.email)}
                                className="text-purple-600 hover:text-purple-900"
                                title="Réinitialiser mot de passe"
                              >
                                <i className="fas fa-key"></i>
                              </button>
                              <button
                                onClick={() => deleteUser(user.id, `${user.prenom} ${user.nom}`)}
                                className="text-red-600 hover:text-red-900"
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
                        <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                          <i className="fas fa-users text-4xl mb-4 text-gray-300"></i>
                          <p>Aucun utilisateur trouvé</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Aucun résultat */}
              {filteredUsers.length === 0 && users.length === 0 && (
                <div className="text-center py-12">
                  <i className="fas fa-users text-gray-300 text-4xl mb-4"></i>
                  <p className="text-gray-500">Aucun utilisateur trouvé</p>
                </div>
              )}
            </div>
          )}

          {/* Intelligence Artificielle */}
          {activeTab === "ia" && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">
                <i className="fas fa-brain text-purple-600 mr-2"></i>
                Gestion du Modèle IA
              </h3>
              
              {/* Statistiques IA */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-blue-500 text-sm">Patients pour entraînement</p>
                      <p className="text-3xl font-bold text-blue-800 mt-2">{iaStats.patientsForTraining}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-database text-blue-600 text-xl"></i>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-emerald-500 text-sm">Précision actuelle</p>
                      <p className="text-3xl font-bold text-emerald-800 mt-2">{trainingStatus.accuracy.toFixed(1)}%</p>
                      <p className="text-sm text-emerald-600 mt-1">{iaStats.lastImprovement}</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-chart-line text-emerald-600 text-xl"></i>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-purple-500 text-sm">Cible de précision</p>
                      <p className="text-3xl font-bold text-purple-800 mt-2">{iaStats.targetAccuracy}%</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-bullseye text-purple-600 text-xl"></i>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-amber-50 to-amber-100 border border-amber-200 rounded-xl p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-amber-500 text-sm">Dernier entraînement</p>
                      <p className="text-lg font-bold text-amber-800 mt-2">{trainingStatus.lastTrained}</p>
                    </div>
                    <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                      <i className="fas fa-clock text-amber-600 text-xl"></i>
                    </div>
                  </div>
                </div>
              </div>

              {/* Panneau de contrôle IA */}
              <div className="mb-8">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
                  <h4 className="font-medium text-gray-800 mb-4">Contrôle du modèle</h4>
                  
                  <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
                    <button
                      onClick={startTraining}
                      disabled={trainingStatus.isTraining}
                      className={`flex-1 py-4 px-6 rounded-lg font-medium flex items-center justify-center ${
                        trainingStatus.isTraining
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
                      }`}
                    >
                      <i className="fas fa-play-circle mr-3 text-xl"></i>
                      {trainingStatus.isTraining ? 'Entraînement en cours...' : 'Lancer entraînement'}
                    </button>
                    
                    <button
                      onClick={validateModel}
                      disabled={trainingStatus.isTraining || trainingStatus.status === "validating"}
                      className={`flex-1 py-4 px-6 rounded-lg font-medium flex items-center justify-center ${
                        trainingStatus.isTraining || trainingStatus.status === "validating"
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700'
                      }`}
                    >
                      <i className="fas fa-check-circle mr-3 text-xl"></i>
                      Valider le modèle
                    </button>
                  </div>
                </div>
              </div>

              {/* Progression de l'entraînement */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-medium text-gray-800">Progression de l'entraînement</h4>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    trainingStatus.status === "training" ? "bg-blue-100 text-blue-700" :
                    trainingStatus.status === "completed" ? "bg-emerald-100 text-emerald-700" :
                    trainingStatus.status === "validating" ? "bg-amber-100 text-amber-700" :
                    "bg-gray-100 text-gray-700"
                  }`}>
                    {trainingStatus.status === "training" && "Entraînement en cours"}
                    {trainingStatus.status === "completed" && "Terminé"}
                    {trainingStatus.status === "validating" && "Validation"}
                    {trainingStatus.status === "ready" && "Prêt"}
                  </span>
                </div>
                
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progression</span>
                      <span>{trainingStatus.progress.toFixed(0)}%</span>
                    </div>
                    <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${
                          trainingStatus.status === "training" ? "bg-gradient-to-r from-blue-500 to-indigo-500" :
                          trainingStatus.status === "completed" ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                          "bg-gradient-to-r from-gray-400 to-gray-500"
                        }`}
                        style={{ width: `${trainingStatus.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Précision du modèle</span>
                      <span>{trainingStatus.accuracy.toFixed(1)}%</span>
                    </div>
                    <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                        style={{ width: `${trainingStatus.accuracy}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    <div className="flex items-center">
                      <i className="fas fa-info-circle text-blue-500 mr-2"></i>
                      <span>Le modèle utilise {iaStats.patientsForTraining} patients anonymisés pour l'entraînement</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Configuration du modèle */}
              <div>
                <h4 className="font-medium text-gray-800 mb-4">Configuration du modèle IA</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-gray-200 rounded-lg p-6">
                    <h5 className="font-medium text-gray-800 mb-4 flex items-center">
                      <i className="fas fa-sliders-h text-purple-600 mr-2"></i>
                      Hyperparamètres
                    </h5>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Taux d'apprentissage
                        </label>
                        <div className="flex items-center">
                          <input
                            type="range"
                            min="0.001"
                            max="0.1"
                            step="0.001"
                            defaultValue="0.01"
                            className="flex-1"
                          />
                          <span className="ml-3 text-sm font-medium text-gray-700">0.01</span>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Nombre d'itérations
                        </label>
                        <input
                          type="number"
                          defaultValue="1000"
                          min="100"
                          max="10000"
                          step="100"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="border border-gray-200 rounded-lg p-6">
                    <h5 className="font-medium text-gray-800 mb-4 flex items-center">
                      <i className="fas fa-filter text-blue-600 mr-2"></i>
                      Sélection des caractéristiques
                    </h5>
                    
                    <div className="space-y-3">
                      {[
                        { name: "Glycémie", checked: true },
                        { name: "HbA1c", checked: true },
                        { name: "Âge", checked: true },
                        { name: "IMC", checked: true },
                        { name: "Tension artérielle", checked: false },
                        { name: "Antécédents familiaux", checked: false }
                      ].map((feature, index) => (
                        <label key={index} className="flex items-center">
                          <input
                            type="checkbox"
                            defaultChecked={feature.checked}
                            className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="ml-3 text-sm text-gray-700">{feature.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Configuration Système */}
          {activeTab === "systeme" && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Configuration du système</h3>
              
              <div className="space-y-8">
                {/* Paramètres généraux */}
                <div className="border border-gray-200 rounded-lg p-6">
                  <h4 className="font-medium text-gray-800 mb-4 flex items-center">
                    <i className="fas fa-cog text-purple-600 mr-2"></i>
                    Paramètres généraux
                  </h4>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Mode maintenance</p>
                        <p className="text-sm text-gray-600">Restreindre l'accès aux utilisateurs</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input id="maintenance-mode" type="checkbox" className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Heures d'ouverture de la clinique
                      </label>
                      <div className="flex space-x-4">
                        <input
                          id="heure-debut"
                          type="time"
                          defaultValue="08:00"
                          className="border border-gray-300 rounded-lg px-3 py-2"
                        />
                        <span className="py-2">à</span>
                        <input
                          id="heure-fin"
                          type="time"
                          defaultValue="18:00"
                          className="border border-gray-300 rounded-lg px-3 py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Durée de conservation des données (jours)
                      </label>
                      <input
                        id="data-retention"
                        type="number"
                        defaultValue="365"
                        min="30"
                        max="730"
                        className="border border-gray-300 rounded-lg px-3 py-2 w-32"
                      />
                    </div>
                  </div>
                </div>

                {/* Paramètres sécurité */}
                <div className="border border-gray-200 rounded-lg p-6">
                  <h4 className="font-medium text-gray-800 mb-4 flex items-center">
                    <i className="fas fa-shield-alt text-red-600 mr-2"></i>
                    Paramètres de sécurité
                  </h4>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Authentification à deux facteurs</p>
                        <p className="text-sm text-gray-600">Exiger la 2FA pour tous les utilisateurs</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input id="2fa" type="checkbox" className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Durée de session (minutes)
                      </label>
                      <input
                        id="session-duration"
                        type="number"
                        defaultValue="30"
                        min="5"
                        max="1440"
                        className="border border-gray-300 rounded-lg px-3 py-2 w-32"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tentatives de connexion autorisées
                      </label>
                      <input
                        id="login-attempts"
                        type="number"
                        defaultValue="3"
                        min="1"
                        max="10"
                        className="border border-gray-300 rounded-lg px-3 py-2 w-32"
                      />
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t">
                    <button
                      onClick={saveSystemSettings}
                      className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      <i className="fas fa-save mr-2"></i>
                      Enregistrer les paramètres
                    </button>
                  </div>
                </div>

                {/* Actions système */}
                <div className="border border-red-200 rounded-lg p-6 bg-red-50">
                  <h4 className="font-medium text-red-800 mb-4 flex items-center">
                    <i className="fas fa-exclamation-triangle text-red-600 mr-2"></i>
                    Actions système
                  </h4>
                  
                  <div className="space-y-3">
                    <button
                      onClick={backupDatabase}
                      className="w-full flex items-center justify-center p-4 border border-red-300 text-red-700 rounded-lg hover:bg-red-100"
                    >
                      <i className="fas fa-database mr-3"></i>
                      Sauvegarder la base de données
                    </button>
                    
                    <button
                      onClick={purgeLogs}
                      className="w-full flex items-center justify-center p-4 border border-amber-300 text-amber-700 rounded-lg hover:bg-amber-100"
                    >
                      <i className="fas fa-history mr-3"></i>
                      Purger les logs système
                    </button>
                    
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center p-4 border border-red-300 text-red-700 rounded-lg hover:bg-red-100"
                    >
                      <i className="fas fa-sign-out-alt mr-3"></i>
                      Déconnexion globale
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal Création/Édition Utilisateur */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {isEditing ? "Modifier l'utilisateur" : "Créer un nouvel utilisateur"}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="nom"
                    value={userForm.nom}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="prenom"
                    value={userForm.prenom}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={userForm.email}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone <span className="text-red-500">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                      +237
                    </span>
                    <input
                      type="tel"
                      name="telephone"
                      value={userForm.telephone}
                      onChange={handleFormChange}
                      className="flex-1 px-4 py-3 rounded-r-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="6XX XXX XXX"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rôle <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="role"
                    value={userForm.role}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="medecin">Médecin</option>
                    <option value="infirmier">Infirmier</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spécialité
                  </label>
                  <select
                    name="specialite"
                    value={userForm.specialite}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">Sélectionner une spécialité</option>
                    <option value="Endocrinologie-Diabétologie">Endocrinologie-Diabétologie</option>
                    <option value="Médecine Générale">Médecine Générale</option>
                    <option value="Médecine Interne">Médecine Interne</option>
                    <option value="Cardiologie">Cardiologie</option>
                    <option value="Infirmier(ère) Diplômé(e)">Infirmier(ère) Diplômé(e)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Établissement
                  </label>
                  <select
                    name="hopital"
                    value={userForm.hopital}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">Sélectionner un établissement</option>
                    <option value="Hôpital Général de Yaoundé">Hôpital Général de Yaoundé</option>
                    <option value="Hôpital Central de Yaoundé">Hôpital Central de Yaoundé</option>
                    <option value="Hôpital Laquintinie de Douala">Hôpital Laquintinie de Douala</option>
                    <option value="CHU de Yaoundé">CHU de Yaoundé</option>
                    <option value="CHU de Douala">CHU de Douala</option>
                    <option value="CFPD-ISGD">CFPD-ISGD</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Matricule/N° d'ordre
                  </label>
                  <input
                    type="text"
                    name="matricule"
                    value={userForm.matricule}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Ex: MED-2021-0456"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Statut
                  </label>
                  <select
                    name="statut"
                    value={userForm.statut}
                    onChange={handleFormChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="actif">Actif</option>
                    <option value="inactif">Inactif</option>
                  </select>
                </div>
                
                {!isEditing && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mot de passe initial
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={userForm.password}
                      onChange={handleFormChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="Laissez vide pour générer automatiquement"
                    />
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start">
                  <i className="fas fa-info-circle text-blue-500 mt-1 mr-3"></i>
                  <div>
                    <p className="text-sm text-blue-800">
                      <strong>Note :</strong> Un email sera envoyé à l'utilisateur avec ses identifiants de connexion. 
                      Le mot de passe doit être changé lors de la première connexion.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-8 flex space-x-3">
              <button 
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
              >
                Annuler
              </button>
              <button 
                onClick={isEditing ? updateUser : createUser}
                disabled={loading}
                className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    {isEditing ? "Mettre à jour" : "Créer l'utilisateur"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;