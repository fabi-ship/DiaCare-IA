// src/components/rdv.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const RendezVous = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType, setFilterType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  
  // Données
  const [rdvs, setRdvs] = useState([]);
  const [stats, setStats] = useState({
    aujourdhui: 0,
    semaine: 0,
    enAttente: 0,
    tauxPresence: 0
  });

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchData();
  }, [selectedDate, filterStatus, filterType, searchTerm]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log("📡 Chargement des rendez-vous...");
      
      // 1. Charger les RDV
      try {
        const params = {
          search: searchTerm || undefined,
          status: filterStatus || undefined,
          type: filterType || undefined
        };
        
        if (selectedDate) params.date = selectedDate;
        
        const response = await api.get('/rdv', { params });
        const data = response.data;
        
        const formattedRdvs = (data.rdvs || []).map(rdv => ({
          id: rdv.id_rdv || rdv.id,
          patient: rdv.patient_nom || `Patient #${rdv.id_patient}`,
          patientId: rdv.id_patient,
          medecin: rdv.medecin_nom || "Non assigné",
          date: rdv.date_rdv ? new Date(rdv.date_rdv).toLocaleDateString('fr-FR') : "N/A",
          heure: rdv.date_rdv ? new Date(rdv.date_rdv).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : "N/A",
          type: rdv.type_rdv || "Consultation",
          statut: rdv.statut === "confirme" ? "Confirmé" : 
                  rdv.statut === "en_attente" ? "En attente" : 
                  rdv.statut === "annule" ? "Annulé" : rdv.statut || "Inconnu",
          notes: rdv.notes,
          motif: rdv.motif
        }));
        
        setRdvs(formattedRdvs);
      } catch (err) {
        console.error("❌ Erreur RDV:", err);
      }
      
      // 2. Charger les stats
      try {
        const response = await api.get('/rdv/stats');
        const data = response.data;
        
        setStats({
          aujourdhui: data.aujourdhui || 0,
          semaine: data.semaine || 0,
          enAttente: data.en_attente || 0,
          tauxPresence: data.taux_presence || 0
        });
      } catch (err) {
        console.error("❌ Erreur stats RDV:", err);
      }
      
    } catch (err) {
      console.error("❌ Erreur générale:", err);
      setError("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les RDV
  const filteredRdvs = rdvs.filter(rdv => {
    const matchesSearch = rdv.patient.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rdv.medecin.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || rdv.statut === filterStatus;
    const matchesType = !filterType || rdv.type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  // Obtenir la couleur du statut
  const getStatusColor = (statut) => {
    switch(statut) {
      case "Confirmé": return "bg-green-100 text-green-700";
      case "En attente": return "bg-amber-100 text-amber-700";
      case "Annulé": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  // Obtenir la couleur du type
  const getTypeColor = (type) => {
    switch(type) {
      case "Urgent": return "bg-red-50 text-red-600";
      case "Consultation": return "bg-blue-50 text-blue-600";
      case "Suivi": return "bg-emerald-50 text-emerald-600";
      default: return "bg-gray-50 text-gray-600";
    }
  };

  // Actions
  const confirmRdv = async (id) => {
    try {
      await api.put(`/rdv/${id}/confirm`);
      await fetchData();
    } catch (err) {
      console.error("❌ Erreur confirmation:", err);
      alert("Erreur lors de la confirmation");
    }
  };

  const cancelRdv = async (id) => {
    if (window.confirm("Annuler ce rendez-vous ?")) {
      try {
        await api.put(`/rdv/${id}/cancel`);
        await fetchData();
      } catch (err) {
        console.error("❌ Erreur annulation:", err);
        alert("Erreur lors de l'annulation");
      }
    }
  };

  const deleteRdv = async (id) => {
    if (window.confirm("Supprimer ce rendez-vous ?")) {
      try {
        await api.delete(`/rdv/${id}`);
        await fetchData();
      } catch (err) {
        console.error("❌ Erreur suppression:", err);
        alert("Erreur lors de la suppression");
      }
    }
  };

  const exportRdvs = async () => {
    try {
      const response = await api.get('/rdv/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rdv_${selectedDate || 'tous'}.csv`);
      link.click();
    } catch (err) {
      console.error("❌ Erreur export:", err);
      alert("Erreur lors de l'export");
    }
  };

  // Vérifier si un jour a des RDV
  const hasRdvOnDay = (day) => {
    const dateStr = `${selectedDate.split('-')[0]}-${selectedDate.split('-')[1]}-${day.toString().padStart(2, '0')}`;
    const formattedDate = new Date(dateStr).toLocaleDateString('fr-FR');
    return rdvs.some(rdv => rdv.date === formattedDate);
  };

  // Compter les RDV pour un jour
  const countRdvsOnDay = (day) => {
    const dateStr = `${selectedDate.split('-')[0]}-${selectedDate.split('-')[1]}-${day.toString().padStart(2, '0')}`;
    const formattedDate = new Date(dateStr).toLocaleDateString('fr-FR');
    return rdvs.filter(rdv => rdv.date === formattedDate).length;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement...</p>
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
                  <i className="fas fa-calendar-alt text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-emerald-800">Rendez-vous</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate("/nouveauRdv")}
                className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg"
              >
                <i className="fas fa-plus mr-2"></i>
                Nouveau RDV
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
              <button onClick={() => fetchData()} className="px-4 py-2 bg-red-600 text-white rounded-lg">
                Réessayer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toolbar */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div className="flex-1 md:mr-4">
              <div className="relative">
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
              
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
                <option value="">Tous statuts</option>
                <option value="Confirmé">Confirmé</option>
                <option value="En attente">En attente</option>
                <option value="Annulé">Annulé</option>
              </select>
              
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
                <option value="">Tous types</option>
                <option value="Consultation">Consultation</option>
                <option value="Suivi">Suivi</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">RDV aujourd'hui</p>
                <p className="text-3xl font-bold mt-2">{stats.aujourdhui}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-calendar-day text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Cette semaine</p>
                <p className="text-3xl font-bold mt-2">{stats.semaine}</p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-calendar-week text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">En attente</p>
                <p className="text-3xl font-bold mt-2">{stats.enAttente}</p>
              </div>
              <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-clock text-white text-xl"></i>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-500 text-sm">Taux présence</p>
                <p className="text-3xl font-bold mt-2">{stats.tauxPresence}%</p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <i className="fas fa-check-circle text-white text-xl"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Liste des RDV */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Rendez-vous</h3>
              <div className="flex space-x-2">
                <button onClick={exportRdvs} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                  <i className="fas fa-download mr-2"></i>
                  Exporter
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date & Heure</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRdvs.length > 0 ? (
                  filteredRdvs.map((rdv) => (
                    <tr key={rdv.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mr-3">
                            <span className="text-white font-bold">{rdv.patient.charAt(0)}</span>
                          </div>
                          <div className="font-medium">{rdv.patient}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">{rdv.date}</div>
                        <div className="text-sm text-gray-500">{rdv.heure}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{rdv.medecin}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(rdv.type)}`}>
                          {rdv.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(rdv.statut)}`}>
                          {rdv.statut}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex space-x-2">
                          <button onClick={() => navigate(`/detailPatient/${rdv.patientId}`)} className="text-blue-600 hover:text-blue-800" title="Voir">
                            <i className="fas fa-eye"></i>
                          </button>
                          {rdv.statut === "En attente" && (
                            <button onClick={() => confirmRdv(rdv.id)} className="text-green-600 hover:text-green-800" title="Confirmer">
                              <i className="fas fa-check"></i>
                            </button>
                          )}
                          {rdv.statut !== "Annulé" && rdv.statut !== "Confirmé" && (
                            <button onClick={() => cancelRdv(rdv.id)} className="text-red-600 hover:text-red-800" title="Annuler">
                              <i className="fas fa-times"></i>
                            </button>
                          )}
                          <button onClick={() => deleteRdv(rdv.id)} className="text-red-600 hover:text-red-800" title="Supprimer">
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                      <i className="fas fa-calendar-times text-4xl mb-4 text-gray-300"></i>
                      <p>Aucun rendez-vous trouvé</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calendrier */}
        <div className="mt-8 bg-white rounded-xl shadow p-6">
          <h3 className="font-bold text-gray-800 mb-4">
            {new Date(selectedDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="grid grid-cols-7 gap-2">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((jour) => (
              <div key={jour} className="text-center font-medium text-gray-500 py-2">{jour}</div>
            ))}
            
            {(() => {
              const date = new Date(selectedDate);
              const year = date.getFullYear();
              const month = date.getMonth();
              const firstDay = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const startOffset = firstDay === 0 ? 6 : firstDay - 1;
              
              return Array.from({ length: 42 }).map((_, index) => {
                const day = index - startOffset + 1;
                if (day < 1 || day > daysInMonth) return <div key={index} className="h-16 border border-gray-200 rounded-lg bg-gray-50"></div>;
                
                const hasRdv = hasRdvOnDay(day);
                const count = countRdvsOnDay(day);
                const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
                
                return (
                  <div 
                    key={index} 
                    className={`h-16 border border-gray-200 rounded-lg p-2 text-center cursor-pointer hover:bg-gray-50 ${
                      hasRdv ? 'bg-emerald-50 border-emerald-300' : ''
                    } ${isToday ? 'border-2 border-blue-400' : ''}`}
                    onClick={() => {
                      const newDate = new Date(year, month, day);
                      setSelectedDate(newDate.toISOString().split('T')[0]);
                    }}
                  >
                    <div className="flex justify-between">
                      <span className={`text-sm font-medium ${hasRdv ? 'text-emerald-700' : 'text-gray-700'}`}>{day}</span>
                      {hasRdv && <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>}
                    </div>
                    {count > 0 && (
                      <div className={`mt-1 text-xs font-medium ${count > 2 ? 'text-blue-600' : 'text-emerald-600'}`}>
                        {count} RDV
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default RendezVous;