// src/components/rapports.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const Rapports = () => {
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState("tous");
  const [filterPeriode, setFilterPeriode] = useState("mois");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReports, setSelectedReports] = useState([]);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [reportType, setReportType] = useState("patient");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("1mois");
  const [selectedFormat, setSelectedFormat] = useState("pdf");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // Données
  const [rapports, setRapports] = useState([]);
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    generes: 0,
    enCours: 0,
    patient: 0,
    statistique: 0
  });

  const typesRapports = [
    { id: "patient", label: "Patient", icon: "fas fa-user", color: "bg-blue-500" },
    { id: "statistique", label: "Statistique", icon: "fas fa-chart-bar", color: "bg-emerald-500" },
    { id: "annuel", label: "Annuel", icon: "fas fa-calendar-alt", color: "bg-purple-500" },
    { id: "ia", label: "Intelligence Artificielle", icon: "fas fa-brain", color: "bg-amber-500" },
    { id: "consultation", label: "Consultation", icon: "fas fa-stethoscope", color: "bg-cyan-500" },
    { id: "export", label: "Export données", icon: "fas fa-database", color: "bg-gray-500" },
  ];

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchAllData();
  }, [filterType, filterPeriode, searchTerm]);

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log("📡 Chargement des rapports...");
      
      // 1. Charger les rapports
      try {
        const params = {
          search: searchTerm || undefined,
          type: filterType !== "tous" ? filterType : undefined,
          periode: filterPeriode !== "tous" ? filterPeriode : undefined
        };
        
        const response = await api.get('/rapports', { params });
        const data = response.data;
        
        const rapportsList = data.rapports || [];
        
        const formattedRapports = rapportsList.map(rapport => ({
          id: rapport.id_rapport,
          titre: rapport.titre || `Rapport #${rapport.id_rapport}`,
          type: rapport.type_rapport || "patient",
          patient: rapport.patient_nom,
          patientId: rapport.id_patient,
          date: rapport.date_generation ? new Date(rapport.date_generation).toLocaleDateString('fr-FR') : "En cours",
          taille: rapport.taille_fichier || "-",
          statut: rapport.statut === "genere" ? "généré" : "en_cours",
          medecin: rapport.generateur_nom || "Système",
          periode: rapport.periode || "N/A",
          description: rapport.description || "",
          chemin: rapport.chemin_fichier
        }));
        
        setRapports(formattedRapports);
        
        // Calculer les stats
        setStats({
          total: formattedRapports.length,
          generes: formattedRapports.filter(r => r.statut === "généré").length,
          enCours: formattedRapports.filter(r => r.statut === "en_cours").length,
          patient: formattedRapports.filter(r => r.type === "patient").length,
          statistique: formattedRapports.filter(r => r.type === "statistique").length,
        });
        
      } catch (err) {
        console.error("❌ Erreur chargement rapports:", err);
      }
      
      // 2. Charger les patients
      try {
        const response = await api.get('/patients?limit=100');
        const data = response.data;
        
        const patientsList = (data.patients || []).map(p => ({
          id: p.id_patient,
          nom: `${p.prenom || ''} ${p.nom || ''}`.trim() || `Patient #${p.id_patient}`
        }));
        
        setPatients(patientsList);
      } catch (err) {
        console.error("❌ Erreur chargement patients:", err);
      }
      
    } catch (err) {
      console.error("❌ Erreur générale:", err);
      setError("Erreur lors du chargement des rapports");
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les rapports
  const filteredRapports = rapports.filter(rapport => {
    if (filterType !== "tous" && rapport.type !== filterType) return false;
    
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const titre = rapport.titre?.toLowerCase() || '';
      const patient = rapport.patient?.toLowerCase() || '';
      const medecin = rapport.medecin?.toLowerCase() || '';
      if (!titre.includes(searchLower) && !patient.includes(searchLower) && !medecin.includes(searchLower)) return false;
    }
    
    return true;
  });

  // Obtenir les infos du type de rapport
  const getReportTypeInfo = (type) => {
    return typesRapports.find(t => t.id === type) || typesRapports[0];
  };

  // Gestion sélection multiple
  const toggleReportSelection = (id) => {
    setSelectedReports(prev =>
      prev.includes(id) ? prev.filter(reportId => reportId !== id) : [...prev, id]
    );
  };

  const selectAllReports = () => {
    if (selectedReports.length === filteredRapports.length) {
      setSelectedReports([]);
    } else {
      setSelectedReports(filteredRapports.map(r => r.id));
    }
  };

  // Générer un rapport
  const handleGenerateReport = async () => {
    setShowGenerateModal(false);
    
    try {
      const rapportData = {
        type: reportType,
        patient_id: selectedPatient || undefined,
        periode: selectedPeriod,
        format: selectedFormat,
        titre: `Rapport ${reportType} - ${new Date().toLocaleDateString('fr-FR')}`
      };
      
      const response = await api.post('/rapports/generate', rapportData);
      const newRapport = response.data.rapport;
      
      // Ajouter le rapport à la liste
      const nouveauRapport = {
        id: newRapport.id_rapport || Date.now(),
        titre: newRapport.titre || rapportData.titre,
        type: reportType,
        patient: selectedPatient ? patients.find(p => p.id === parseInt(selectedPatient))?.nom : null,
        patientId: selectedPatient ? parseInt(selectedPatient) : null,
        date: "En cours",
        taille: "-",
        statut: "en_cours",
        medecin: user ? `${user.prenom} ${user.nom}` : "Dr. Nkono",
        periode: selectedPeriod === "1mois" ? "1 mois" : 
                 selectedPeriod === "3mois" ? "3 mois" : 
                 selectedPeriod === "6mois" ? "6 mois" : "1 an",
        description: `Rapport ${reportType} en cours de génération`
      };
      
      setRapports(prev => [nouveauRapport, ...prev]);
      
      // Rafraîchir après 5 secondes
      setTimeout(async () => {
        await fetchAllData();
      }, 5000);
      
    } catch (err) {
      console.error("❌ Erreur génération:", err);
      alert("Erreur lors de la génération du rapport");
    }
  };

  // Télécharger un rapport
  const downloadReport = async (id) => {
    const rapport = rapports.find(r => r.id === id);
    if (!rapport) return;
    
    try {
      const response = await api.get(`/rapports/${id}/download`, { responseType: 'blob' });
      
      const extension = rapport.chemin?.split('.').pop() || 'pdf';
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rapport_${rapport.id}.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
    } catch (err) {
      console.error("❌ Erreur téléchargement:", err);
      alert("Erreur lors du téléchargement");
    }
  };

  // Supprimer un rapport
  const deleteReport = async (id) => {
    if (window.confirm("Supprimer ce rapport ?")) {
      try {
        await api.delete(`/rapports/${id}`);
        setRapports(prev => prev.filter(r => r.id !== id));
        setSelectedReports(prev => prev.filter(reportId => reportId !== id));
      } catch (err) {
        console.error("❌ Erreur suppression:", err);
        alert("Erreur lors de la suppression");
      }
    }
  };

  // Exporter plusieurs rapports
  const exportSelectedReports = async () => {
    if (selectedReports.length === 0) {
      alert("Sélectionnez au moins un rapport");
      return;
    }
    
    try {
      const response = await api.post('/rapports/export', {
        rapport_ids: selectedReports
      }, { responseType: 'blob' });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rapports_${new Date().toISOString().split('T')[0]}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
    } catch (err) {
      console.error("❌ Erreur export:", err);
      alert("Erreur lors de l'export");
    }
  };

  // Aperçu
  const previewReport = (id) => {
    window.open(`/api/rapports/${id}/preview`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement des rapports...</p>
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
                <h1 className="ml-3 text-xl font-bold text-emerald-800">DiabCare - Rapports</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setShowGenerateModal(true)}
                className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700"
              >
                <i className="fas fa-plus mr-2"></i>
                Nouveau Rapport
              </button>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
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
              <p className="text-red-800 flex-1">{error}</p>
              <button 
                onClick={() => {
                  setError(null);
                  fetchAllData();
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Réessayer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Bar */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-sm text-gray-600">Rapports</p>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <p className="text-2xl font-bold text-emerald-600">{stats.generes}</p>
              <p className="text-sm text-gray-600">Générés</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{stats.enCours}</p>
              <p className="text-sm text-gray-600">En cours</p>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-600">{stats.patient}</p>
              <p className="text-sm text-gray-600">Patients</p>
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
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="tous">Tous les types</option>
                {typesRapports.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>

              <select
                value={filterPeriode}
                onChange={(e) => setFilterPeriode(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="mois">Ce mois</option>
                <option value="trimestre">Ce trimestre</option>
                <option value="annee">Cette année</option>
                <option value="tous">Toute période</option>
              </select>

              <div className="relative">
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              {selectedReports.length > 0 && (
                <>
                  <button
                    onClick={exportSelectedReports}
                    className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                  >
                    <i className="fas fa-file-export mr-2"></i>
                    Exporter ({selectedReports.length})
                  </button>
                  <button
                    onClick={() => setSelectedReports([])}
                    className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    <i className="fas fa-times mr-2"></i>
                    Annuler
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Liste des rapports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {filteredRapports.length > 0 ? (
            filteredRapports.map((rapport) => {
              const typeInfo = getReportTypeInfo(rapport.type);
              const isGenerating = rapport.statut === "en_cours";
              
              return (
                <div key={rapport.id} className="bg-white rounded-xl shadow overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-3">
                        <div className={`${typeInfo.color} w-10 h-10 rounded-lg flex items-center justify-center`}>
                          <i className={`${typeInfo.icon} text-white`}></i>
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-800">{rapport.titre}</h3>
                          <p className="text-sm text-gray-600">
                            {rapport.patient ? `Patient: ${rapport.patient}` : 'Rapport général'}
                          </p>
                        </div>
                      </div>
                      
                      <input
                        type="checkbox"
                        checked={selectedReports.includes(rapport.id)}
                        onChange={() => toggleReportSelection(rapport.id)}
                        className="rounded border-gray-300 text-emerald-600"
                        disabled={isGenerating}
                      />
                    </div>
                    
                    <p className="text-gray-600 mb-4">{rapport.description}</p>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600">Date</p>
                        <p className="font-medium">{rapport.date}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Taille</p>
                        <p className="font-medium">{rapport.taille}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Médecin</p>
                        <p className="font-medium">{rapport.medecin}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Période</p>
                        <p className="font-medium">{rapport.periode}</p>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center pt-4 border-t">
                      <div>
                        {isGenerating ? (
                          <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                            <i className="fas fa-spinner fa-spin mr-2"></i>
                            En cours...
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm">
                            <i className="fas fa-check-circle mr-2"></i>
                            Généré
                          </span>
                        )}
                      </div>
                      
                      <div className="flex space-x-2">
                        {!isGenerating && (
                          <>
                            <button
                              onClick={() => previewReport(rapport.id)}
                              className="text-blue-600 hover:text-blue-800 p-2"
                              title="Aperçu"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            <button
                              onClick={() => downloadReport(rapport.id)}
                              className="text-emerald-600 hover:text-emerald-800 p-2"
                              title="Télécharger"
                            >
                              <i className="fas fa-download"></i>
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => deleteReport(rapport.id)}
                          className="text-red-600 hover:text-red-800 p-2"
                          title="Supprimer"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 bg-white rounded-xl shadow p-12 text-center">
              <i className="fas fa-file-medical text-gray-300 text-4xl mb-4"></i>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun rapport</h3>
              <p className="text-gray-600 mb-6">Commencez par générer votre premier rapport</p>
              <button 
                onClick={() => setShowGenerateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg"
              >
                <i className="fas fa-plus mr-2"></i>
                Générer un rapport
              </button>
            </div>
          )}
        </div>

        {/* Modèles de rapports */}
        <div className="mt-8 bg-white rounded-xl shadow p-6">
          <h3 className="font-bold text-gray-800 mb-4">Modèles de rapports rapides</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {typesRapports.map((type) => (
              <button
                key={type.id}
                onClick={() => {
                  setReportType(type.id);
                  setSelectedPatient("");
                  setShowGenerateModal(true);
                }}
                className="p-4 border border-gray-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50 transition text-center"
              >
                <div className={`${type.color} w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3`}>
                  <i className={`${type.icon} text-white text-xl`}></i>
                </div>
                <p className="font-medium text-sm">{type.label}</p>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Modal Générer rapport */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Générer un rapport</h3>
              <button onClick={() => setShowGenerateModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Type de rapport</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {typesRapports.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setReportType(type.id)}
                      className={`p-4 border rounded-lg flex flex-col items-center ${
                        reportType === type.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-emerald-300'
                      }`}
                    >
                      <div className={`${type.color} w-10 h-10 rounded-lg flex items-center justify-center mb-2`}>
                        <i className={`${type.icon} text-white`}></i>
                      </div>
                      <span className="font-medium text-sm">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              
              {reportType === "patient" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Patient</label>
                  <select 
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    value={selectedPatient}
                    onChange={(e) => setSelectedPatient(e.target.value)}
                  >
                    <option value="">Sélectionner...</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>{patient.nom}</option>
                    ))}
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Période</label>
                <select 
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                >
                  <option value="7jours">7 derniers jours</option>
                  <option value="1mois">1 mois</option>
                  <option value="3mois">3 mois</option>
                  <option value="6mois">6 mois</option>
                  <option value="1an">1 an</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input type="radio" name="format" value="pdf" checked={selectedFormat === "pdf"} onChange={() => setSelectedFormat("pdf")} className="mr-2" />
                    <span>PDF</span>
                  </label>
                  <label className="flex items-center">
                    <input type="radio" name="format" value="excel" checked={selectedFormat === "excel"} onChange={() => setSelectedFormat("excel")} className="mr-2" />
                    <span>Excel</span>
                  </label>
                  <label className="flex items-center">
                    <input type="radio" name="format" value="word" checked={selectedFormat === "word"} onChange={() => setSelectedFormat("word")} className="mr-2" />
                    <span>Word</span>
                  </label>
                </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t flex space-x-3">
              <button onClick={() => setShowGenerateModal(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg">
                Annuler
              </button>
              <button 
                onClick={handleGenerateReport}
                disabled={reportType === "patient" && !selectedPatient}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg disabled:opacity-50"
              >
                Générer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rapports;