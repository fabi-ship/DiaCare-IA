// src/components/dashboard.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const Dashboard = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  
  // États pour les données
  const [stats, setStats] = useState({
    total_patients: 0,
    high_risk_patients: 0,
    active_alerts: 0,
    consultations: 0
  });
  
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [recentPatients, setRecentPatients] = useState([]);
  const [glucoseData, setGlucoseData] = useState([]);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log("📡 Chargement des données du dashboard...");
      
      // Récupérer les statistiques
      let statsData = { stats: {} };
      try {
        const statsResponse = await api.get('/dashboard/stats');
        statsData = statsResponse.data;
        console.log("✅ Stats reçues:", statsData);
      } catch (err) {
        console.error("❌ Erreur stats:", err);
        // Valeurs par défaut
        statsData = { stats: {} };
      }
      
      // Récupérer les alertes récentes
      let alertsData = { alerts: [] };
      try {
        const alertsResponse = await api.get('/dashboard/alerts/recent?limit=3');
        alertsData = alertsResponse.data;
        console.log("✅ Alertes reçues:", alertsData);
      } catch (err) {
        console.error("❌ Erreur alertes:", err);
        alertsData = { alerts: [] };
      }
      
      // Récupérer les patients récents
      let patientsData = { patients: [] };
      try {
        const patientsResponse = await api.get('/patients?limit=4');
        patientsData = patientsResponse.data;
        console.log("✅ Patients reçus:", patientsData);
      } catch (err) {
        console.error("❌ Erreur patients:", err);
        patientsData = { patients: [] };
      }
      
      // Récupérer les données de glycémie
      let glucoseResponse = { labels: [], datasets: [] };
      try {
        const response = await api.get('/dashboard/charts/glucose?days=7');
        glucoseResponse = response.data;
        console.log("✅ Glucose reçu:", glucoseResponse);
      } catch (err) {
        console.error("❌ Erreur glucose:", err);
        // Données par défaut pour le graphique
        glucoseResponse = {
          labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
          datasets: [{
            label: 'Glycémie moyenne',
            data: [1.8, 1.7, 1.6, 1.5, 1.4, 1.5, 1.6]
          }]
        };
      }
      
      // Extraire les stats avec des valeurs par défaut
      const s = statsData.stats || {};
      setStats({
        total_patients: s.total_patients || 0,
        high_risk_patients: s.high_risk_patients || 0,
        active_alerts: s.active_alerts || 0,
        consultations: s.consultations || 0
      });
      
      // Formater les alertes
      const alerts = alertsData.alerts || [];
      setRecentAlerts(alerts.map(alert => ({
        id: alert.id_alerte,
        patient: alert.patient?.nom_complet || `Patient #${alert.id_patient}`,
        patientId: alert.id_patient,
        type: alert.type_alerte === "glycemie" ? "Glycémie élevée" : 
               alert.type_alerte === "hba1c" ? "HbA1c élevée" :
               alert.type_alerte === "pression" ? "Pression artérielle" : "Alerte",
        value: alert.valeur_actuelle || "N/A",
        time: getTimeAgo(alert.date_creation),
        priority: alert.severite === "haute" || alert.severite === "critique" ? "high" : "medium"
      })));
      
      // Formater les patients
      const patients = patientsData.patients || [];
      setRecentPatients(patients.map(patient => ({
        id: patient.id_patient,
        name: `${patient.prenom || ''} ${patient.nom || ''}`.trim() || `Patient #${patient.id_patient}`,
        age: patient.age || "N/A",
        glucose: patient.derniers_parametres?.glycemie_a_jeun ? 
                 `${patient.derniers_parametres.glycemie_a_jeun} g/L` : "N/A",
        risk: patient.derniere_evaluation?.niveau_risque === "eleve" ? "Élevé" :
              patient.derniere_evaluation?.niveau_risque === "modere" ? "Modéré" : "Faible"
      })));
      
      // Données pour le graphique
      setGlucoseData(glucoseResponse);
      
    } catch (err) {
      console.error("❌ Erreur générale dashboard:", err);
      setError("Impossible de charger les données du tableau de bord");
    } finally {
      setLoading(false);
    }
  };

  // Calculer le temps écoulé
  const getTimeAgo = (dateString) => {
    if (!dateString) return "Récent";
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      
      if (diffHrs < 1) return "À l'instant";
      if (diffHrs < 24) return `Il y a ${diffHrs}h`;
      return `Il y a ${Math.floor(diffHrs / 24)}j`;
    } catch {
      return "Récent";
    }
  };

  // Fonction de déconnexion
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    navigate("/connexion");
  };

  // Redirections
  const handleAlertClick = () => navigate("/alertes");
  const handleProfileClick = () => navigate("/profilUser");
  const handleNewPatient = () => navigate("/creationPatient");
  const handleGenerateReport = () => navigate("/rapports");
  const handlePlanRdv = () => navigate("/rdv");
  const handleViewStats = () => navigate("/statistiques");
  const handleSettings = () => navigate("/parametres");

  // Obtenir les initiales du nom
  const getUserInitials = () => {
    if (!user) return "U";
    return `${user.prenom?.charAt(0) || ''}${user.nom?.charAt(0) || ''}`;
  };

  // Obtenir le nom complet
  const getUserFullName = () => {
    if (!user) return "Dr. Utilisateur";
    return user.role === 'medecin' ? `Dr. ${user.prenom} ${user.nom}` : 
           user.role === 'infirmier' ? `Inf. ${user.prenom} ${user.nom}` : 
           `${user.prenom} ${user.nom}`;
  };

  // Données pour les cartes de stats
  const statsData = [
    { 
      title: "Patients Totaux", 
      value: stats.total_patients.toString(), 
      icon: "fas fa-users", 
      color: "bg-blue-500", 
      trend: "Cette semaine", 
      link: "/listePatients" 
    },
    { 
      title: "Risque Élevé", 
      value: stats.high_risk_patients.toString(), 
      icon: "fas fa-exclamation-triangle", 
      color: "bg-red-500", 
      trend: "À surveiller", 
      link: "/listePatients?filter=risque-eleve" 
    },
    { 
      title: "Consultations", 
      value: stats.consultations.toString(), 
      icon: "fas fa-calendar-check", 
      color: "bg-emerald-500", 
      trend: "Aujourd'hui", 
      link: "/rdv" 
    },
    { 
      title: "Alertes Actives", 
      value: stats.active_alerts.toString(), 
      icon: "fas fa-bell", 
      color: "bg-purple-500", 
      trend: "En attente", 
      link: "/alertes" 
    },
  ];

  // Préparer les données du graphique
  const chartLabels = glucoseData.labels || ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const chartData = glucoseData.datasets?.[0]?.data || [1.8, 1.7, 1.6, 1.5, 1.4, 1.5, 1.6];

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white shadow-lg transition-all duration-300 relative`}>
        {/* Logo */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-heartbeat text-white text-xl"></i>
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="text-xl font-bold text-emerald-800">DiabCare</h1>
                <p className="text-xs text-gray-500">Dashboard</p>
              </div>
            )}
          </div>
        </div>

        {/* Menu Navigation */}
        <nav className="p-4 space-y-2">
          <Link to="/dashboard" className="flex items-center space-x-3 p-3 bg-emerald-50 text-emerald-700 rounded-lg">
            <i className="fas fa-home w-5"></i>
            {sidebarOpen && <span>Dashboard</span>}
          </Link>
          
          <Link to="/listePatients" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
            <i className="fas fa-users w-5"></i>
            {sidebarOpen && <span>Patients</span>}
          </Link>
          
          <Link to="/alertes" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
            <i className="fas fa-bell w-5"></i>
            {sidebarOpen && (
              <>
                <span>Alertes</span>
                {stats.active_alerts > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                    {stats.active_alerts}
                  </span>
                )}
              </>
            )}
          </Link>
          
          <Link to="/rapports" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
            <i className="fas fa-file-medical w-5"></i>
            {sidebarOpen && <span>Rapports</span>}
          </Link>
          
          <Link to="/statistiques" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
            <i className="fas fa-chart-bar w-5"></i>
            {sidebarOpen && <span>Statistiques</span>}
          </Link>
          
          <Link to="/rdv" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
            <i className="fas fa-calendar-alt w-5"></i>
            {sidebarOpen && <span>Rendez-vous</span>}
          </Link>
          
          {/* Séparateur */}
          <div className="pt-4 border-t">
            <Link to="/profilUser" className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg">
              <i className="fas fa-user-circle w-5"></i>
              {sidebarOpen && <span>Mon Profil</span>}
            </Link>
            
            <button 
              onClick={handleLogout}
              className="flex items-center space-x-3 p-3 text-gray-600 hover:bg-gray-100 rounded-lg w-full"
            >
              <i className="fas fa-sign-out-alt w-5"></i>
              {sidebarOpen && <span>Déconnexion</span>}
            </button>
          </div>
        </nav>
        
        {/* Bouton toggle sidebar */}
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute bottom-4 left-4 bg-gray-100 p-2 rounded-lg hover:bg-gray-200"
        >
          <i className={`fas fa-chevron-${sidebarOpen ? 'left' : 'right'}`}></i>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="bg-white shadow-sm px-6 py-4 sticky top-0 z-10">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Tableau de Bord</h2>
              <p className="text-gray-600">Bienvenue, {getUserFullName()}</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative hidden md:block">
                <div className="flex items-center bg-gray-100 rounded-lg px-4 py-2">
                  <i className="fas fa-search text-gray-400 mr-2"></i>
                  <input 
                    type="text" 
                    placeholder="Rechercher patient..." 
                    className="bg-transparent outline-none w-64"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        navigate(`/listePatients?search=${e.target.value}`);
                      }
                    }}
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                {/* Cloche de notifications */}
                <button 
                  onClick={handleAlertClick}
                  className="relative focus:outline-none"
                >
                  <i className="fas fa-bell text-gray-600 text-xl cursor-pointer hover:text-emerald-600 transition-colors"></i>
                  {stats.active_alerts > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {stats.active_alerts}
                    </span>
                  )}
                </button>
                
                {/* Profil utilisateur */}
                <button 
                  onClick={handleProfileClick}
                  className="flex items-center space-x-3 focus:outline-none hover:opacity-80 transition-opacity"
                >
                  <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold">{getUserInitials()}</span>
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-sm font-medium">{getUserFullName()}</p>
                    <p className="text-xs text-gray-500">
                      {user?.role === 'admin' ? 'Administrateur' : 
                       user?.role === 'medecin' ? 'Médecin' : 'Infirmier'}
                    </p>
                  </div>
                </button>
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
                <p className="text-red-800 flex-1">{error}</p>
                <button 
                  onClick={() => {
                    setError(null);
                    fetchDashboardData();
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Réessayer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Dashboard Content */}
        <main className="p-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {statsData.map((stat, index) => (
              <button
                key={index}
                onClick={() => stat.link && navigate(stat.link)}
                className="bg-white rounded-xl shadow p-6 hover:shadow-md transition-shadow text-left focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-gray-500 text-sm">{stat.title}</p>
                    <p className="text-3xl font-bold mt-2 text-gray-800">{stat.value}</p>
                    <p className="text-sm text-gray-500 mt-1">{stat.trend}</p>
                  </div>
                  <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                    <i className={`${stat.icon} text-white text-xl`}></i>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Charts and Lists Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Graphique simple */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-800">Évolution glycémie moyenne</h3>
                <button 
                  onClick={handleViewStats}
                  className="text-emerald-600 hover:text-emerald-700 text-sm font-medium"
                >
                  <i className="fas fa-expand mr-1"></i>
                  Voir détails
                </button>
              </div>
              <div className="h-64 flex items-end space-x-2">
                {chartLabels.slice(0, 7).map((label, index) => {
                  const value = chartData[index] || 0;
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center">
                      <div 
                        className="w-full bg-gradient-to-t from-emerald-400 to-teal-500 rounded-t-lg"
                        style={{ height: `${Math.min(value * 100, 300)}px` }}
                      ></div>
                      <span className="text-xs text-gray-600 mt-2">
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 text-center">
                <span className="text-sm text-gray-600">7 derniers jours</span>
              </div>
            </div>

            {/* Alertes récentes */}
            <div className="bg-white rounded-xl shadow">
              <div className="p-6 border-b">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-gray-800">Alertes récentes</h3>
                  <button 
                    onClick={handleAlertClick}
                    className="text-emerald-600 hover:text-emerald-700 text-sm font-medium focus:outline-none"
                  >
                    Voir tout
                  </button>
                </div>
              </div>
              <div className="divide-y">
                {recentAlerts.length > 0 ? (
                  recentAlerts.map((alert) => (
                    <button
                      key={alert.id}
                      onClick={() => navigate(`/detailPatient/${alert.patientId}`)}
                      className="w-full p-4 hover:bg-gray-50 transition text-left focus:outline-none"
                    >
                      <div className="flex items-center">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-4 ${
                          alert.priority === "high" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                        }`}>
                          <i className="fas fa-exclamation"></i>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-800">{alert.patient}</p>
                          <p className="text-sm text-gray-600">{alert.type}: {alert.value}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-500">{alert.time}</p>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <i className="fas fa-check-circle text-emerald-500 text-3xl mb-2"></i>
                    <p>Aucune alerte récente</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Patients récents et Actions rapides */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Patients récents */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow">
              <div className="p-6 border-b">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-gray-800">Patients récents</h3>
                  <Link to="/listePatients" className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
                    Voir tout
                  </Link>
                </div>
              </div>
              <div className="divide-y">
                {recentPatients.length > 0 ? (
                  recentPatients.map((patient) => (
                    <div key={patient.id} className="p-4 hover:bg-gray-50 transition">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mr-4">
                          <span className="text-white font-bold">{patient.name?.charAt(0) || '?'}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between">
                            <p className="font-medium text-gray-800">{patient.name}</p>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              patient.risk === "Élevé" ? "bg-red-100 text-red-700" :
                              patient.risk === "Modéré" ? "bg-amber-100 text-amber-700" :
                              "bg-green-100 text-green-700"
                            }`}>
                              {patient.risk}
                            </span>
                          </div>
                          <div className="flex text-sm text-gray-600 mt-1">
                            <span className="mr-4"><i className="fas fa-user mr-1"></i> {patient.age} ans</span>
                            <span><i className="fas fa-tint mr-1"></i> {patient.glucose}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <Link to={`/detailPatient/${patient.id}`} className="text-emerald-600 hover:text-emerald-700 text-sm">
                            <i className="fas fa-eye mr-1"></i> Détails
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <i className="fas fa-users text-3xl mb-2 text-gray-300"></i>
                    <p>Aucun patient récent</p>
                  </div>
                )}
              </div>
            </div>

            {/* Actions rapides */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">Actions rapides</h3>
              <div className="space-y-4">
                <button 
                  onClick={handleNewPatient}
                  className="w-full flex items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <i className="fas fa-plus text-blue-600 text-xl mr-3"></i>
                  <div className="text-left">
                    <p className="font-medium text-gray-800">Nouveau patient</p>
                    <p className="text-sm text-gray-600">Ajouter un patient</p>
                  </div>
                </button>
                
                <button 
                  onClick={handleGenerateReport}
                  className="w-full flex items-center p-4 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <i className="fas fa-file-medical text-emerald-600 text-xl mr-3"></i>
                  <div className="text-left">
                    <p className="font-medium text-gray-800">Générer rapport</p>
                    <p className="text-sm text-gray-600">Rapport patient</p>
                  </div>
                </button>
                
                <button 
                  onClick={handlePlanRdv}
                  className="w-full flex items-center p-4 bg-amber-50 hover:bg-amber-100 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-amber-200"
                >
                  <i className="fas fa-calendar-plus text-amber-600 text-xl mr-3"></i>
                  <div className="text-left">
                    <p className="font-medium text-gray-800">Planifier RDV</p>
                    <p className="text-sm text-gray-600">Nouveau rendez-vous</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;