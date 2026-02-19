// src/components/detailPatient.jsx
import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Plot from 'react-plotly.js';
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const DetailPatient = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("informations");
  const [riskLevel, setRiskLevel] = useState("modéré");
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [user, setUser] = useState(null);

  // Données
  const [patient, setPatient] = useState(null);
  const [medicalData, setMedicalData] = useState({
    poids: null,
    taille: null,
    imc: null,
    glycemieJeune: null,
    glycemiePostPrandiale: null,
    hba1c: null,
    tensionArterielle: null,
    frequenceCardiaque: null,
    creatinine: null,
    traitement: "",
    allergies: "",
    antecedents: ""
  });

  const [glucoseHistory, setGlucoseHistory] = useState({
    dates: [],
    glycemie: [],
    hba1c: []
  });

  const [consultations, setConsultations] = useState([]);
  const [lastEvaluation, setLastEvaluation] = useState(null);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchPatientData();
  }, [id]);

  const fetchPatientData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log(`📡 Chargement du patient #${id}...`);
      
      // 1. Infos patient
      let patientData = null;
      try {
        const patientResponse = await api.get(`/patients/${id}`);
        patientData = patientResponse.data.patient || patientResponse.data;
        setPatient(patientData);
      } catch (err) {
        console.error("❌ Erreur chargement patient:", err);
        setError("Patient non trouvé");
        setLoading(false);
        return;
      }
      
      // 2. Paramètres médicaux
      try {
        const paramsResponse = await api.get(`/patients/${id}/parameters?limit=30`);
        const params = paramsResponse.data.parameters || [];
        
        if (params.length > 0) {
          const lastParams = params[0];
          setMedicalData({
            poids: lastParams.poids,
            taille: lastParams.taille || patientData.taille,
            imc: lastParams.imc,
            glycemieJeune: lastParams.glycemie_a_jeun,
            glycemiePostPrandiale: lastParams.glycemie_post_prandiale,
            hba1c: lastParams.hba1c,
            tensionArterielle: lastParams.tension ? lastParams.tension : 
                             (lastParams.tension_systolique && lastParams.tension_diastolique ? 
                              `${lastParams.tension_systolique}/${lastParams.tension_diastolique}` : null),
            frequenceCardiaque: lastParams.frequence_cardiaque,
            creatinine: lastParams.creatinine,
            traitement: typeof patientData.notes_medicales === 'string' ? patientData.notes_medicales : 
                       patientData.notes_medicales?.traitements_actuels || "",
            allergies: typeof patientData.notes_medicales === 'string' ? patientData.notes_medicales : 
                      patientData.notes_medicales?.allergies || "",
            antecedents: typeof patientData.notes_medicales === 'string' ? patientData.notes_medicales : 
                        `${patientData.notes_medicales?.antecedents_personnels || ''} ${patientData.notes_medicales?.antecedents_familiaux || ''}`.trim()
          });
          
          // Préparer les données pour le graphique
          const recentParams = params.slice(0, 30).reverse();
          const dates = recentParams.map(p => {
            const d = new Date(p.date_prise);
            return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}`;
          });
          
          const glycemie = recentParams.map(p => p.glycemie_a_jeun || p.glycemie_post_prandiale || null);
          const hba1c = recentParams.map(p => p.hba1c || null);
          
          setGlucoseHistory({ dates, glycemie, hba1c });
        }
      } catch (err) {
        console.error("❌ Erreur chargement paramètres:", err);
      }
      
      // 3. Consultations
      try {
        // const consultResponse = await api.get(`/patients/${id}/consultations`);
        // setConsultations(consultResponse.data || []);
        setConsultations([
          { id: 1, date: new Date().toLocaleDateString('fr-FR'), type: "Consultation", medecin: patientData.medecin_nom || "Dr. Nkono", notes: "Consultation de suivi" }
        ]);
      } catch (err) {
        console.error("❌ Erreur chargement consultations:", err);
      }
      
      // 4. Évaluation risque
      try {
        // const evalResponse = await api.get(`/patients/${id}/evaluations/latest`);
        // setLastEvaluation(evalResponse.data);
      } catch (err) {
        console.error("❌ Erreur chargement évaluation:", err);
      }
      
    } catch (err) {
      console.error("❌ Erreur générale:", err);
      setError("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  // Évaluer le risque
  const evaluateRisk = async () => {
    setEvaluating(true);
    setShowRiskModal(true);
    
    try {
      const response = await api.post(`/ai/predict/patient/${id}`, {});
      const evaluation = response.data.evaluation;
      setLastEvaluation(evaluation);
      
      if (evaluation.niveau_risque === "eleve") setRiskLevel("élevé");
      else if (evaluation.niveau_risque === "modere") setRiskLevel("modéré");
      else setRiskLevel("faible");
      
    } catch (err) {
      console.error("❌ Erreur évaluation:", err);
      // Fallback
      if (medicalData.hba1c > 9 || medicalData.glycemiePostPrandiale > 2.5) setRiskLevel("élevé");
      else if (medicalData.hba1c > 8 || medicalData.glycemiePostPrandiale > 2.0) setRiskLevel("modéré");
      else setRiskLevel("faible");
    } finally {
      setEvaluating(false);
    }
  };

  // Calcul automatique IMC
  useEffect(() => {
    if (medicalData.poids && medicalData.taille) {
      const imc = medicalData.poids / ((medicalData.taille / 100) ** 2);
      setMedicalData(prev => ({ ...prev, imc: imc.toFixed(1) }));
    }
  }, [medicalData.poids, medicalData.taille]);

  const getRiskColor = () => {
    switch(riskLevel) {
      case "faible": return "bg-green-500";
      case "modéré": return "bg-yellow-500";
      case "élevé": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getRiskText = () => {
    switch(riskLevel) {
      case "faible": return "Faible";
      case "modéré": return "Modéré";
      case "élevé": return "Élevé";
      default: return "Inconnu";
    }
  };

  const moyenneGlycemie = () => {
    if (!glucoseHistory.glycemie.length) return "N/A";
    const valeurs = glucoseHistory.glycemie.filter(g => g !== null);
    if (valeurs.length === 0) return "N/A";
    const sum = valeurs.reduce((a, b) => a + b, 0);
    return (sum / valeurs.length).toFixed(1);
  };

  const moyenneHba1c = () => {
    if (!glucoseHistory.hba1c.length) return "N/A";
    const valeurs = glucoseHistory.hba1c.filter(h => h !== null);
    if (valeurs.length === 0) return "N/A";
    const sum = valeurs.reduce((a, b) => a + b, 0);
    return (sum / valeurs.length).toFixed(1);
  };

  const getTendance = () => {
    if (glucoseHistory.hba1c.length < 2) return "Stable";
    const dernier = glucoseHistory.hba1c[glucoseHistory.hba1c.length - 1];
    const avantDernier = glucoseHistory.hba1c[glucoseHistory.hba1c.length - 2];
    if (!dernier || !avantDernier) return "Stable";
    if (dernier < avantDernier) return "Amélioration";
    if (dernier > avantDernier) return "Dégradation";
    return "Stable";
  };

  const glucoseData = {
    x: glucoseHistory.dates,
    y: glucoseHistory.glycemie,
    type: 'scatter',
    mode: 'lines+markers',
    name: 'Glycémie (g/L)',
    line: { color: '#10B981', width: 3 },
    marker: { size: 8 }
  };

  const hba1cData = {
    x: glucoseHistory.dates,
    y: glucoseHistory.hba1c,
    type: 'scatter',
    mode: 'lines+markers',
    name: 'HbA1c (%)',
    yaxis: 'y2',
    line: { color: '#3B82F6', width: 3, dash: 'dash' },
    marker: { size: 8 }
  };

  const plotLayout = {
    autosize: true,
    margin: { t: 10, r: 50, b: 40, l: 50 },
    yaxis: { title: 'Glycémie (g/L)', titlefont: { color: '#10B981' } },
    yaxis2: { title: 'HbA1c (%)', titlefont: { color: '#3B82F6' }, overlaying: 'y', side: 'right' },
    showlegend: true,
    legend: { x: 0, y: 1.2, orientation: 'h' },
    hovermode: 'closest'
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

  if (error || !patient) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow">
          <i className="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
          <p className="text-red-600 mb-4">{error || "Patient non trouvé"}</p>
          <Link to="/listePatients" className="px-4 py-2 bg-emerald-600 text-white rounded-lg">
            Retour à la liste
          </Link>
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
              <Link to="/listePatients" className="text-emerald-600 hover:text-emerald-700">
                <i className="fas fa-arrow-left"></i>
              </Link>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-heartbeat text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-emerald-800">Détail Patient</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative">
                <i className="fas fa-bell text-gray-600 text-xl cursor-pointer"></i>
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">2</span>
              </div>
              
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

      {/* Patient Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                <span className="text-white text-2xl font-bold">
                  {patient.prenom?.charAt(0)}{patient.nom?.charAt(0)}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  {patient.prenom} {patient.nom}
                  <span className="ml-3 text-lg font-normal text-gray-600">
                    • {patient.age || calculateAge(patient.date_naissance)} ans
                  </span>
                </h2>
                <p className="text-gray-600">
                  Diabète {patient.type_diabete || "Non spécifié"} • 
                  Diagnostic: {patient.date_diagnostic ? new Date(patient.date_diagnostic).toLocaleDateString('fr-FR') : "N/A"}
                </p>
              </div>
            </div>
            
            <div className="mt-4 md:mt-0 flex space-x-3">
              <button onClick={evaluateRisk} disabled={evaluating} className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg disabled:opacity-50">
                {evaluating ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-brain mr-2"></i>}
                Évaluer le risque IA
              </button>
              <Link to={`/editionPatient/${id}`} className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg">
                <i className="fas fa-edit mr-2"></i>
                Modifier
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs */}
        <div className="mb-6 border-b">
          <nav className="flex space-x-8">
            {["informations", "medical", "historique", "graphiques", "traitement"].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`py-3 px-1 font-medium ${
                activeTab === tab ? "text-emerald-600 border-b-2 border-emerald-600" : "text-gray-600 hover:text-emerald-500"
              }`}>
                {tab === "informations" && "Informations"}
                {tab === "medical" && "Données médicales"}
                {tab === "historique" && "Historique"}
                {tab === "graphiques" && "Graphiques"}
                {tab === "traitement" && "Traitement"}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow p-6">
          {/* Informations */}
          {activeTab === "informations" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Informations personnelles</h3>
                <div className="space-y-3">
                  <div className="flex"><span className="w-32 text-gray-600">Nom complet</span><span className="font-medium">{patient.prenom} {patient.nom}</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Date naissance</span><span>{patient.date_naissance ? new Date(patient.date_naissance).toLocaleDateString('fr-FR') : "N/A"}</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Âge</span><span>{patient.age || calculateAge(patient.date_naissance)} ans</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Genre</span><span>{patient.genre === 'M' ? 'Masculin' : patient.genre === 'F' ? 'Féminin' : patient.genre}</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Téléphone</span><span>{patient.telephone || "Non renseigné"}</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Email</span><span>{patient.email || "Non renseigné"}</span></div>
                  <div className="flex"><span className="w-32 text-gray-600">Adresse</span><span>{patient.adresse || "Non renseignée"}</span></div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Suivi médical</h3>
                <div className="space-y-3">
                  <div className="flex"><span className="w-40 text-gray-600">Date diagnostic</span><span>{patient.date_diagnostic ? new Date(patient.date_diagnostic).toLocaleDateString('fr-FR') : "N/A"}</span></div>
                  <div className="flex"><span className="w-40 text-gray-600">Type diabète</span><span>{patient.type_diabete || "Non spécifié"}</span></div>
                  <div className="flex"><span className="w-40 text-gray-600">Médecin référent</span><span>{patient.medecin_nom || "Non assigné"}</span></div>
                  <div className="flex"><span className="w-40 text-gray-600">Dernière consultation</span><span>{consultations[0]?.date || "N/A"}</span></div>
                </div>
              </div>
            </div>
          )}

          {/* Données médicales */}
          {activeTab === "medical" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="col-span-2">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Paramètres vitaux</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg"><p className="text-sm text-gray-600">Poids</p><p className="text-2xl font-bold">{medicalData.poids || "N/A"} <span className="text-sm">kg</span></p></div>
                  <div className="p-4 bg-gray-50 rounded-lg"><p className="text-sm text-gray-600">Taille</p><p className="text-2xl font-bold">{medicalData.taille || "N/A"} <span className="text-sm">cm</span></p></div>
                  <div className="p-4 bg-gray-50 rounded-lg"><p className="text-sm text-gray-600">IMC</p><p className="text-2xl font-bold">{medicalData.imc || "N/A"}</p></div>
                  <div className="p-4 bg-blue-50 rounded-lg"><p className="text-sm text-gray-600">Glycémie à jeun</p><p className="text-2xl font-bold text-blue-600">{medicalData.glycemieJeune || "N/A"} <span className="text-sm">g/L</span></p></div>
                  <div className="p-4 bg-purple-50 rounded-lg"><p className="text-sm text-gray-600">HbA1c</p><p className="text-2xl font-bold text-purple-600">{medicalData.hba1c || "N/A"} <span className="text-sm">%</span></p></div>
                  <div className="p-4 bg-red-50 rounded-lg"><p className="text-sm text-gray-600">Tension</p><p className="text-2xl font-bold text-red-600">{medicalData.tensionArterielle || "N/A"}</p></div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Risque actuel</h3>
                <div className={`p-6 rounded-lg text-center ${getRiskColor()} bg-opacity-10`}>
                  <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 ${getRiskColor()}`}>
                    <i className="fas fa-exclamation text-white text-2xl"></i>
                  </div>
                  <p className="text-xl font-bold mb-2">Risque {getRiskText()}</p>
                  <button onClick={evaluateRisk} className="mt-4 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg">
                    <i className="fas fa-sync-alt mr-2"></i>
                    Actualiser
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Historique */}
          {activeTab === "historique" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Historique des consultations</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Notes</th></tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {consultations.map((c) => (
                      <tr key={c.id}><td className="px-6 py-4 whitespace-nowrap">{c.date}</td><td className="px-6 py-4 whitespace-nowrap">{c.type}</td><td className="px-6 py-4 whitespace-nowrap">{c.medecin}</td><td className="px-6 py-4">{c.notes}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Graphiques */}
          {activeTab === "graphiques" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Évolution des paramètres</h3>
              <div className="h-80">
                {glucoseHistory.dates.length > 0 ? (
                  <Plot data={[glucoseData, hba1cData]} layout={plotLayout} config={{ responsive: true }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <div className="h-full flex items-center justify-center bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune donnée disponible</p>
                  </div>
                )}
              </div>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3"><i className="fas fa-tint text-blue-600"></i></div>
                    <div><p className="text-sm text-gray-600">Glycémie moyenne</p><p className="text-xl font-bold">{moyenneGlycemie()} g/L</p></div>
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mr-3"><i className="fas fa-vial text-purple-600"></i></div>
                    <div><p className="text-sm text-gray-600">HbA1c moyenne</p><p className="text-xl font-bold">{moyenneHba1c()}%</p></div>
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3"><i className="fas fa-chart-line text-green-600"></i></div>
                    <div><p className="text-sm text-gray-600">Tendance</p><p className={`text-xl font-bold ${getTendance() === "Amélioration" ? "text-green-600" : getTendance() === "Dégradation" ? "text-red-600" : "text-gray-600"}`}>{getTendance()}</p></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Traitement */}
          {activeTab === "traitement" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Traitement actuel</h3>
                <div className="p-6 bg-gray-50 rounded-lg"><p className="text-gray-800">{medicalData.traitement || "Aucun traitement enregistré"}</p></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div><h4 className="font-medium text-gray-800 mb-2">Allergies</h4><div className="p-4 bg-red-50 rounded-lg"><p>{medicalData.allergies || "Aucune allergie connue"}</p></div></div>
                <div><h4 className="font-medium text-gray-800 mb-2">Antécédents</h4><div className="p-4 bg-gray-50 rounded-lg"><p className="whitespace-pre-line">{medicalData.antecedents || "Aucun antécédent"}</p></div></div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal Évaluation Risque IA */}
      {showRiskModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Évaluation du Risque IA</h3>
              <button onClick={() => setShowRiskModal(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times text-xl"></i></button>
            </div>
            
            {evaluating ? (
              <div className="text-center py-8"><i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i><p>Calcul en cours...</p></div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${getRiskColor()} bg-opacity-20`}>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getRiskColor()}`}>
                      <i className="fas fa-exclamation text-white text-xl"></i>
                    </div>
                  </div>
                  <h4 className="text-2xl font-bold mb-2">Risque {getRiskText()}</h4>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h5 className="font-semibold mb-2">Facteurs :</h5>
                  <ul className="text-sm space-y-1">
                    {medicalData.hba1c > 9 && <li><i className="fas fa-check-circle text-red-500 mr-2"></i>HbA1c très élevée ({medicalData.hba1c}%)</li>}
                    {medicalData.hba1c > 8 && medicalData.hba1c <= 9 && <li><i className="fas fa-check-circle text-amber-500 mr-2"></i>HbA1c élevée ({medicalData.hba1c}%)</li>}
                    {medicalData.glycemiePostPrandiale > 2.5 && <li><i className="fas fa-check-circle text-red-500 mr-2"></i>Glycémie très élevée ({medicalData.glycemiePostPrandiale} g/L)</li>}
                    {medicalData.glycemiePostPrandiale > 2.0 && medicalData.glycemiePostPrandiale <= 2.5 && <li><i className="fas fa-check-circle text-amber-500 mr-2"></i>Glycémie élevée ({medicalData.glycemiePostPrandiale} g/L)</li>}
                    {medicalData.imc > 30 && <li><i className="fas fa-check-circle text-red-500 mr-2"></i>Obésité (IMC: {medicalData.imc})</li>}
                    {medicalData.imc > 25 && medicalData.imc <= 30 && <li><i className="fas fa-check-circle text-amber-500 mr-2"></i>Surpoids (IMC: {medicalData.imc})</li>}
                  </ul>
                </div>
                
                <div className="flex space-x-3">
                  <button onClick={() => setShowRiskModal(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg">Fermer</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const calculateAge = (dateString) => {
  if (!dateString) return "N/A";
  const birthDate = new Date(dateString);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
};

export default DetailPatient;