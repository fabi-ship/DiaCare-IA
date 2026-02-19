// src/components/listePatients.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

<Link to={`/detailPatient/${patient.id_patient}`}>
  Voir détails
</Link>

const ListePatients = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRisk, setFilterRisk] = useState("tous");
  const [sortBy, setSortBy] = useState("nom");
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  const [patients, setPatients] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    if (!currentUser) { navigate('/connexion'); return; }
    fetchPatients();
  }, [searchTerm, filterRisk, sortBy, pagination.page]);

  const fetchPatients = async () => {
    setLoading(true); setError(null);
    try {
      const params = { page: pagination.page, limit: pagination.limit, search: searchTerm || undefined };
      const response = await api.get('/patients', { params });
      const data = response.data;
      
      let patientsList = data.patients || [];
      
      // Enrichir avec le risque
      patientsList = await Promise.all(patientsList.map(async (patient) => {
        try {
          const lastParams = patient.derniers_parametres;
          if (lastParams) {
            if (lastParams.hba1c > 9 || lastParams.glycemie_a_jeun > 2.5) patient.risque = "Élevé";
            else if (lastParams.hba1c > 8 || lastParams.glycemie_a_jeun > 2.0) patient.risque = "Modéré";
            else patient.risque = "Faible";
          } else patient.risque = "Inconnu";
        } catch { patient.risque = "Inconnu"; }
        return patient;
      }));
      
      // Filtrer par risque
      if (filterRisk !== "tous") patientsList = patientsList.filter(p => p.risque === filterRisk);
      
      // Trier
      patientsList.sort((a, b) => {
        if (sortBy === "nom") return `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`);
        if (sortBy === "age") return (b.age || 0) - (a.age || 0);
        if (sortBy === "risque") {
          const riskOrder = { "Élevé": 3, "Modéré": 2, "Faible": 1, "Inconnu": 0 };
          return (riskOrder[b.risque] || 0) - (riskOrder[a.risque] || 0);
        }
        return 0;
      });
      
      setPatients(patientsList);
      setPagination({ page: data.page || 1, limit: data.limit || 10, total: data.total || patientsList.length, pages: data.pages || 1 });
    } catch (err) { console.error(err); setError("Erreur de chargement"); } finally { setLoading(false); }
  };

  const stats = {
    total: patients.length,
    eleve: patients.filter(p => p.risque === "Élevé").length,
    modere: patients.filter(p => p.risque === "Modéré").length,
    faible: patients.filter(p => p.risque === "Faible").length,
  };

  const togglePatientSelection = (id) => {
    setSelectedPatients(prev => prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]);
  };

  const selectAllPatients = () => {
    if (selectedPatients.length === patients.length) setSelectedPatients([]);
    else setSelectedPatients(patients.map(p => p.id_patient));
  };

  const handleBulkAction = async (action) => {
    if (selectedPatients.length === 0) { alert("Sélectionnez au moins un patient"); return; }
    if (action === "rapport") navigate(`/rapports?patients=${selectedPatients.join(',')}`);
    else if (action === "export") {
      try {
        const response = await api.post('/patients/export', { patient_ids: selectedPatients }, { responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a'); link.href = url; link.setAttribute('download', 'patients_export.csv'); link.click();
      } catch (err) { console.error(err); alert("Erreur export"); }
    } else alert("Action non implémentée");
  };

  const getRiskColor = (risk) => {
    switch(risk) {
      case "Élevé": return "bg-red-100 text-red-700";
      case "Modéré": return "bg-yellow-100 text-yellow-700";
      case "Faible": return "bg-green-100 text-green-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const formatPhone = (phone) => phone ? (phone.startsWith('+237') ? phone : `+237 ${phone}`) : "Non renseigné";
  const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('fr-FR') : "N/A";

  if (loading && patients.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center"><i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i><p>Chargement...</p></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard" className="text-emerald-600 hover:text-emerald-700"><i className="fas fa-arrow-left"></i></Link>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-heartbeat text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-emerald-800">Patients</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/creationPatient" className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg">
                <i className="fas fa-plus mr-2"></i>Nouveau Patient
              </Link>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold">{user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
              <p className="text-red-800 flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800"><i className="fas fa-times"></i></button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center">
              <div><p className="text-sm text-gray-600">Total</p><p className="text-2xl font-bold">{stats.total}</p></div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><i className="fas fa-users text-blue-600"></i></div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center">
              <div><p className="text-sm text-gray-600">Risque élevé</p><p className="text-2xl font-bold text-red-600">{stats.eleve}</p></div>
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><i className="fas fa-exclamation-triangle text-red-600"></i></div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center">
              <div><p className="text-sm text-gray-600">Risque modéré</p><p className="text-2xl font-bold text-yellow-600">{stats.modere}</p></div>
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center"><i className="fas fa-exclamation-circle text-yellow-600"></i></div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center">
              <div><p className="text-sm text-gray-600">Risque faible</p><p className="text-2xl font-bold text-green-600">{stats.faible}</p></div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><i className="fas fa-check-circle text-green-600"></i></div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div className="flex-1 md:mr-4">
              <div className="relative">
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                <input type="text" placeholder="Rechercher..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <select value={filterRisk} onChange={(e) => setFilterRisk(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
                <option value="tous">Tous risques</option>
                <option value="Élevé">Élevé</option>
                <option value="Modéré">Modéré</option>
                <option value="Faible">Faible</option>
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
                <option value="nom">Trier par nom</option>
                <option value="age">Trier par âge</option>
                <option value="risque">Trier par risque</option>
              </select>
              {selectedPatients.length > 0 && (
                <div className="flex items-center space-x-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  <span className="text-sm font-medium text-emerald-700">{selectedPatients.length} sélectionné(s)</span>
                  <select onChange={(e) => handleBulkAction(e.target.value)} className="border border-emerald-300 bg-white text-emerald-700 rounded-lg px-3 py-1 text-sm" defaultValue="">
                    <option value="" disabled>Actions</option>
                    <option value="rapport">Rapports</option>
                    <option value="export">Exporter</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tableau */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left w-12"><input type="checkbox" checked={selectedPatients.length === patients.length && patients.length > 0} onChange={selectAllPatients} className="rounded border-gray-300 text-emerald-600" /></th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Âge / Genre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paramètres</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risque</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dernière consultation</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {patients.length > 0 ? patients.map((patient) => {
                  const isSelected = selectedPatients.includes(patient.id_patient);
                  const lastParams = patient.derniers_parametres || {};
                  return (
                    <tr key={patient.id_patient} className={`hover:bg-gray-50 ${isSelected ? 'bg-emerald-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap"><input type="checkbox" checked={isSelected} onChange={() => togglePatientSelection(patient.id_patient)} className="rounded border-gray-300 text-emerald-600" /></td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${isSelected ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-blue-500 to-cyan-500'}`}>
                            <span className="text-white font-bold">{patient.prenom?.charAt(0)}{patient.nom?.charAt(0)}</span>
                          </div>
                          <div>
                            <div className={`font-medium ${isSelected ? 'text-emerald-800' : 'text-gray-900'}`}>{patient.prenom} {patient.nom}</div>
                            <div className={`text-sm ${isSelected ? 'text-emerald-600' : 'text-gray-500'}`}><i className="fas fa-phone mr-1"></i>{formatPhone(patient.telephone)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm"><span className={`font-medium ${isSelected ? 'text-emerald-700' : ''}`}>{patient.age || "N/A"} ans</span>
                        <div className={isSelected ? 'text-emerald-500' : 'text-gray-500'}>{patient.genre === 'M' ? 'M' : patient.genre === 'F' ? 'F' : '?'}</div></div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <div className="flex items-center"><i className={`fas fa-tint mr-2 ${isSelected ? 'text-emerald-500' : 'text-blue-500'}`}></i><span>{lastParams.glycemie_a_jeun ? `${lastParams.glycemie_a_jeun} g/L` : "N/A"}</span></div>
                          <div className="flex items-center mt-1"><i className={`fas fa-vial mr-2 ${isSelected ? 'text-emerald-500' : 'text-purple-500'}`}></i><span>{lastParams.hba1c ? `${lastParams.hba1c}%` : "N/A"}</span></div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap"><span className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskColor(patient.risque)}`}>{patient.risque}</span></td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${isSelected ? 'text-emerald-600' : 'text-gray-500'}`}>{formatDate(patient.derniere_consultation)}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${isSelected ? 'text-emerald-700' : ''}`}>{patient.medecin_nom || "Non assigné"}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Link to={`/detailPatient/${patient.id_patient}`} className="text-emerald-600 hover:text-emerald-900" title="Voir"><i className="fas fa-eye"></i></Link>
                          <Link to={`/editionPatient/${patient.id_patient}`} className="text-blue-600 hover:text-blue-900" title="Modifier"><i className="fas fa-edit"></i></Link>
                        </div>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="8" className="px-6 py-12 text-center text-gray-500"><i className="fas fa-users text-4xl mb-4 text-gray-300"></i><p>Aucun patient</p></td></tr>
                )}
              </tbody>
            </table>
          </div>
                    {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-700">
                  Page {pagination.page} sur {pagination.pages}
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))} 
                    disabled={pagination.page === 1}
                    className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Précédent
                  </button>
                  <button 
                    onClick={() => setPagination(p => ({ ...p, page: Math.min(p.pages, p.page + 1) }))} 
                    disabled={pagination.page === pagination.pages}
                    className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ListePatients;