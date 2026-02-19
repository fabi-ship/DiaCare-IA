import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from '../services/api';

const Alertes = () => {
  const [filterType, setFilterType] = useState("toutes");
  const [filterPriority, setFilterPriority] = useState("toutes");
  const [filterStatus, setFilterStatus] = useState("toutes");
  const [selectedAlerts, setSelectedAlerts] = useState([]);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedAlertToResolve, setSelectedAlertToResolve] = useState(null);
  
  // États pour les données API
  const [alertes, setAlertes] = useState([]);
  const [alertTypes, setAlertTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    resolue: 0,
    haute: 0,
    moyenne: 0,
    basse: 0
  });

  // Charger les types d'alertes
  useEffect(() => {
    fetchAlertTypes();
  }, []);

  // Charger les alertes
  useEffect(() => {
    fetchAlertes();
  }, [filterType, filterPriority, filterStatus]);

  const fetchAlertTypes = async () => {
    try {
      const response = await api.get('/alerts/types');
      setAlertTypes(response.data);
    } catch (err) {
      console.error("Erreur chargement types:", err);
      // Types par défaut
      setAlertTypes([
        { id: "glycemie", label: "Glycémie", icon: "fa-tint", color: "bg-blue-500" },
        { id: "hba1c", label: "HbA1c", icon: "fa-vial", color: "bg-purple-500" },
        { id: "pression", label: "Pression", icon: "fa-heartbeat", color: "bg-red-500" },
        { id: "poids", label: "Poids", icon: "fa-weight", color: "bg-amber-500" },
        { id: "rdv", label: "Rendez-vous", icon: "fa-calendar-times", color: "bg-emerald-500" },
        { id: "traitement", label: "Traitement", icon: "fa-pills", color: "bg-cyan-500" }
      ]);
    }
  };

  const fetchAlertes = async () => {
    setLoading(true);
    setError(null);
    try {
      // Construire les paramètres de filtre
      const params = {};
      if (filterType !== "toutes") params.type = filterType;
      if (filterPriority !== "toutes") params.severite = filterPriority;
      if (filterStatus !== "toutes") params.statut = filterStatus;
      
      const response = await api.get('/alerts', { params });
      const data = response.data;
      
      // S'assurer que data est un tableau
      const alertesArray = Array.isArray(data) ? data : (data.alerts || []);
      
      setAlertes(alertesArray);
      
      // Calculer les stats
      const active = alertesArray.filter(a => a.statut === 'active').length;
      const resolue = alertesArray.filter(a => a.statut === 'resolue').length;
      const haute = alertesArray.filter(a => a.severite === 'haute' || a.severite === 'critique').length;
      const moyenne = alertesArray.filter(a => a.severite === 'moyenne' || a.severite === 'warning').length;
      const basse = alertesArray.filter(a => a.severite === 'basse' || a.severite === 'info').length;
      
      setStats({
        total: alertesArray.length,
        active,
        resolue,
        haute,
        moyenne,
        basse
      });
      
    } catch (err) {
      console.error("Erreur chargement alertes:", err);
      setError("Impossible de charger les alertes");
      setAlertes([]);
    } finally {
      setLoading(false);
    }
  };

  // Récupérer les infos utilisateur du localStorage
  const getUserInfo = () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  };

  const user = getUserInfo() || { prenom: 'Dr.', nom: 'Nkono', role: 'Médecin' };

  // Filtrer les alertes (côté client en plus des filtres API)
  const filteredAlertes = alertes.filter(alerte => {
    const matchesType = filterType === "toutes" || alerte.type_alerte === filterType;
    const matchesPriority = filterPriority === "toutes" || alerte.severite === filterPriority;
    const matchesStatus = filterStatus === "toutes" || alerte.statut === filterStatus;
    return matchesType && matchesPriority && matchesStatus;
  });

  // Obtenir les infos du type d'alerte
  const getAlertTypeInfo = (type) => {
    return alertTypes.find(t => t.id === type) || alertTypes[0] || {
      id: type,
      label: type,
      icon: "fa-bell",
      color: "bg-gray-500"
    };
  };

  // Obtenir la couleur de priorité
  const getPriorityColor = (priority) => {
    switch(priority) {
      case "critique":
      case "haute": return "bg-red-100 text-red-700";
      case "warning":
      case "moyenne": return "bg-yellow-100 text-yellow-700";
      case "info":
      case "basse": return "bg-blue-100 text-blue-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  // Obtenir l'icône de priorité
  const getPriorityIcon = (priority) => {
    switch(priority) {
      case "critique":
      case "haute": return "fas fa-exclamation-triangle";
      case "warning":
      case "moyenne": return "fas fa-exclamation-circle";
      case "info":
      case "basse": return "fas fa-info-circle";
      default: return "fas fa-bell";
    }
  };

  // Gestion sélection multiple
  const toggleAlertSelection = (id) => {
    setSelectedAlerts(prev =>
      prev.includes(id)
        ? prev.filter(alertId => alertId !== id)
        : [...prev, id]
    );
  };

  const selectAllAlerts = () => {
    if (selectedAlerts.length === filteredAlertes.length) {
      setSelectedAlerts([]);
    } else {
      setSelectedAlerts(filteredAlertes.map(a => a.id_alerte));
    }
  };

  // Résoudre une alerte
  const handleResolveAlert = (id) => {
    setSelectedAlertToResolve(id);
    setShowResolveModal(true);
  };

  const confirmResolveAlert = async (notes) => {
    try {
      await api.put(`/alerts/${selectedAlertToResolve}/resolve`, { notes });
      await fetchAlertes(); // Recharger les alertes
      setShowResolveModal(false);
      setSelectedAlertToResolve(null);
    } catch (err) {
      console.error("Erreur résolution:", err);
      alert("Erreur lors de la résolution de l'alerte");
    }
  };

  // Résoudre plusieurs alertes
  const resolveSelectedAlerts = async () => {
    if (selectedAlerts.length === 0) {
      alert("Veuillez sélectionner au moins une alerte");
      return;
    }
    
    try {
      await Promise.all(selectedAlerts.map(id => 
        api.put(`/alerts/${id}/resolve`, {})
      ));
      await fetchAlertes(); // Recharger les alertes
      setSelectedAlerts([]);
      alert(`${selectedAlerts.length} alerte(s) marquée(s) comme résolue(s)`);
    } catch (err) {
      console.error("Erreur résolution multiple:", err);
      alert("Erreur lors de la résolution des alertes");
    }
  };

  // Supprimer une alerte
  const deleteAlert = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette alerte ?")) {
      try {
        await api.delete(`/alerts/${id}`);
        await fetchAlertes(); // Recharger les alertes
      } catch (err) {
        console.error("Erreur suppression:", err);
        alert("Erreur lors de la suppression de l'alerte");
      }
    }
  };

  // Formater la date
  const formatDate = (dateString) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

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
                <h1 className="ml-3 text-xl font-bold text-emerald-800">DiabCare - Alertes</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative">
                <i className="fas fa-bell text-gray-600 text-xl"></i>
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {stats.active}
                </span>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold">
                    {user.prenom?.charAt(0)}{user.nom?.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium">{user.prenom} {user.nom}</p>
                  <p className="text-xs text-gray-500">{user.role}</p>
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Toolbar */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div className="flex flex-wrap gap-3">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="toutes">Tous les types</option>
                {alertTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>

              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="toutes">Toutes priorités</option>
                <option value="haute">Haute priorité</option>
                <option value="moyenne">Moyenne priorité</option>
                <option value="basse">Basse priorité</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="toutes">Tous statuts</option>
                <option value="active">Actives seulement</option>
                <option value="resolue">Résolues seulement</option>
              </select>
            </div>

            <div className="flex space-x-3">
              {selectedAlerts.length > 0 && (
                <>
                  <button
                    onClick={resolveSelectedAlerts}
                    className="flex items-center px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
                  >
                    <i className="fas fa-check-circle mr-2"></i>
                    Résoudre ({selectedAlerts.length})
                  </button>
                  <button
                    onClick={() => setSelectedAlerts([])}
                    className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    <i className="fas fa-times mr-2"></i>
                    Annuler sélection
                  </button>
                </>
              )}
              
              <button className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700">
                <i className="fas fa-cog mr-2"></i>
                Paramètres alertes
              </button>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-xl shadow p-12 text-center">
            <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
            <p className="text-gray-600">Chargement des alertes...</p>
          </div>
        )}

        {/* Liste des alertes */}
        {!loading && (
          <div className="space-y-4">
            {filteredAlertes.map((alerte) => {
              const typeInfo = getAlertTypeInfo(alerte.type_alerte);
              const priorityColor = getPriorityColor(alerte.severite);
              const priorityIcon = getPriorityIcon(alerte.severite);
              
              return (
                <div 
                  key={alerte.id_alerte} 
                  className={`bg-white rounded-xl shadow overflow-hidden ${
                    alerte.statut === "resolue" ? "opacity-75" : ""
                  }`}
                >
                  <div className="p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
                      {/* Côté gauche : Info alerte */}
                      <div className="flex-1">
                        <div className="flex items-start space-x-4">
                          <div className={`${typeInfo.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                            <i className={`fas ${typeInfo.icon} text-white text-xl`}></i>
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <h3 className="text-lg font-bold text-gray-800">
                                Patient #{alerte.id_patient}
                              </h3>
                              <span className={`px-3 py-1 rounded-full text-sm font-medium ${priorityColor}`}>
                                <i className={`${priorityIcon} mr-1`}></i>
                                {alerte.severite === "haute" ? "Haute priorité" : 
                                 alerte.severite === "moyenne" ? "Priorité moyenne" : "Basse priorité"}
                              </span>
                              {alerte.statut === "resolue" && (
                                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm">
                                  <i className="fas fa-check-circle mr-1"></i>
                                  Résolue
                                </span>
                              )}
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                              <div>
                                <p className="text-sm text-gray-600">Type</p>
                                <p className="font-medium">{typeInfo.label}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Valeur</p>
                                <p className="font-bold text-red-600">{alerte.valeur_actuelle || "N/A"}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Seuil</p>
                                <p className="font-medium">{alerte.valeur_seuil || "N/A"}</p>
                              </div>
                            </div>
                            
                            <p className="mt-3 text-gray-600">
                              <i className="fas fa-comment mr-2"></i>
                              {alerte.message || alerte.notes || "Aucun commentaire"}
                            </p>
                            
                            <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-gray-500">
                              <span>
                                <i className="far fa-clock mr-1"></i>
                                {formatDate(alerte.date_creation)}
                              </span>
                              <span>
                                <i className="fas fa-user-md mr-1"></i>
                                Dr. {alerte.createur_nom || "Inconnu"}
                              </span>
                              {alerte.statut === "resolue" && alerte.date_resolution && (
                                <span className="text-emerald-600">
                                  <i className="fas fa-check mr-1"></i>
                                  Résolue le {formatDate(alerte.date_resolution)}
                                  {alerte.resolveur_nom && ` par ${alerte.resolveur_nom}`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Côté droit : Actions */}
                      <div className="flex flex-col space-y-3">
                        <div className="flex space-x-2">
                          <input
                            type="checkbox"
                            checked={selectedAlerts.includes(alerte.id_alerte)}
                            onChange={() => toggleAlertSelection(alerte.id_alerte)}
                            className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          
                          <Link
                            to={`/detailPatient/${alerte.id_patient}`}
                            className="flex items-center px-3 py-2 text-blue-600 hover:text-blue-800"
                            title="Voir patient"
                          >
                            <i className="fas fa-eye"></i>
                          </Link>
                          
                          {alerte.statut === "active" && (
                            <button
                              onClick={() => handleResolveAlert(alerte.id_alerte)}
                              className="flex items-center px-3 py-2 text-emerald-600 hover:text-emerald-800"
                              title="Résoudre l'alerte"
                            >
                              <i className="fas fa-check-circle"></i>
                            </button>
                          )}
                          
                          <button
                            onClick={() => deleteAlert(alerte.id_alerte)}
                            className="flex items-center px-3 py-2 text-red-600 hover:text-red-800"
                            title="Supprimer l'alerte"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                        
                        <Link
                          to={`/detailPatient/${alerte.id_patient}`}
                          className="flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm"
                        >
                          <i className="fas fa-stethoscope mr-2"></i>
                          Intervenir
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Si aucune alerte */}
        {!loading && filteredAlertes.length === 0 && (
          <div className="bg-white rounded-xl shadow p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 rounded-full mb-6">
              <i className="fas fa-check-circle text-emerald-600 text-3xl"></i>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune alerte</h3>
            <p className="text-gray-600">
              {filterType !== "toutes" || filterPriority !== "toutes" || filterStatus !== "toutes"
                ? "Aucune alerte ne correspond à vos filtres"
                : "Toutes les alertes sont résolues !"}
            </p>
          </div>
        )}

        {/* Statistiques */}
        {!loading && alertes.length > 0 && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">Répartition par priorité</h3>
              <div className="space-y-4">
                {[
                  { label: "Haute priorité", count: stats.haute, color: "bg-red-500", width: stats.total > 0 ? (stats.haute / stats.total) * 100 : 0 },
                  { label: "Priorité moyenne", count: stats.moyenne, color: "bg-yellow-500", width: stats.total > 0 ? (stats.moyenne / stats.total) * 100 : 0 },
                  { label: "Basse priorité", count: stats.basse, color: "bg-blue-500", width: stats.total > 0 ? (stats.basse / stats.total) * 100 : 0 },
                ].map((item, index) => (
                  <div key={index}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">{item.label}</span>
                      <span className="text-sm font-bold">{item.count}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`${item.color} h-2 rounded-full`}
                        style={{ width: `${item.width}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
          
      </main>

      {/* Modal Résolution alerte */}
      {showResolveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Résoudre l'alerte</h3>
              <button 
                onClick={() => setShowResolveModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-600 mb-4">
                Vous êtes sur le point de marquer cette alerte comme résolue. 
                Veuillez ajouter des notes si nécessaire.
              </p>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes de résolution
                </label>
                <textarea
                  id="resolutionNotes"
                  rows="4"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Décrivez les actions prises pour résoudre cette alerte..."
                ></textarea>
              </div>
            </div>
            
            <div className="flex space-x-3">
              <button 
                onClick={() => setShowResolveModal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
              >
                Annuler
              </button>
              <button 
                onClick={() => {
                  const notes = document.getElementById('resolutionNotes').value;
                  confirmResolveAlert(notes);
                }}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700"
              >
                <i className="fas fa-check-circle mr-2"></i>
                Marquer comme résolue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Alertes;