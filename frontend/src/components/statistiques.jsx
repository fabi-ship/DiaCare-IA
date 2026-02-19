// src/components/statistiques.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Plot from 'react-plotly.js';
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const Statistiques = () => {
  const navigate = useNavigate();
  const [periode, setPeriode] = useState("3mois");
  const [typeGraphique, setTypeGraphique] = useState("glycemie");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // États pour les données
  const [kpiData, setKpiData] = useState([
    { title: "Patients actifs", value: "0", change: "0%", icon: "fas fa-users", color: "bg-blue-500" },
    { title: "Glycémie moyenne", value: "0 g/L", change: "0%", icon: "fas fa-tint", color: "bg-emerald-500" },
    { title: "HbA1c moyenne", value: "0%", change: "0%", icon: "fas fa-vial", color: "bg-purple-500" },
    { title: "Observance", value: "0%", change: "0%", icon: "fas fa-chart-line", color: "bg-amber-500" },
    { title: "Consultations/mois", value: "0", change: "0%", icon: "fas fa-calendar-check", color: "bg-cyan-500" },
    { title: "Patients à risque", value: "0", change: "0", icon: "fas fa-exclamation-triangle", color: "bg-red-500" }
  ]);

  const [glucoseData, setGlucoseData] = useState({
    x: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin"],
    y: [1.6, 1.5, 1.4, 1.3, 1.2, 1.1]
  });

  const [hba1cData, setHba1cData] = useState({
    x: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin"],
    y: [8.5, 8.2, 7.9, 7.6, 7.3, 7.0]
  });

  const [ageData, setAgeData] = useState([
    { age: '20-30', count: 0 },
    { age: '31-40', count: 0 },
    { age: '41-50', count: 0 },
    { age: '51-60', count: 0 },
    { age: '61-70', count: 0 },
    { age: '71+', count: 0 }
  ]);

  const [diabeteTypeData, setDiabeteTypeData] = useState([
    { type: 'Type 2', value: 0, color: '#10B981' },
    { type: 'Type 1', value: 0, color: '#3B82F6' },
    { type: 'Gestationnel', value: 0, color: '#8B5CF6' }
  ]);

  const [statsDemographiques, setStatsDemographiques] = useState({
    ageMoyen: 0,
    hommesPourcentage: 50,
    femmesPourcentage: 50,
    imcMoyen: 0,
    tensionMoyenne: "0/0",
    consultationsMoyennes: 0
  });

  const [evolutionMensuelle, setEvolutionMensuelle] = useState([]);
  const [indicateursPerformance, setIndicateursPerformance] = useState([]);
  const [insightsIA, setInsightsIA] = useState([]);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchAllStats();
  }, [periode]);

  const fetchAllStats = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log("📡 Chargement des statistiques...");
      
      // 1. Statistiques globales
      try {
        const globalResponse = await api.get('/statistiques/globales', { params: { periode } });
        const data = globalResponse.data;
        
        setKpiData([
          { title: "Patients actifs", value: data.patients_actifs?.toString() || "0", change: "+8%", icon: "fas fa-users", color: "bg-blue-500" },
          { title: "Glycémie moyenne", value: `${data.glycemie_moyenne || 0} g/L`, change: "-12%", icon: "fas fa-tint", color: "bg-emerald-500" },
          { title: "HbA1c moyenne", value: `${data.hba1c_moyenne || 0}%`, change: "-8%", icon: "fas fa-vial", color: "bg-purple-500" },
          { title: "Observance", value: `${data.observance_moyenne || 0}%`, change: "+4%", icon: "fas fa-chart-line", color: "bg-amber-500" },
          { title: "Consultations/mois", value: data.consultations_mensuelles?.toString() || "0", change: "+15%", icon: "fas fa-calendar-check", color: "bg-cyan-500" },
          { title: "Patients à risque", value: data.patients_risque_eleve?.toString() || "0", change: "+2", icon: "fas fa-exclamation-triangle", color: "bg-red-500" }
        ]);
      } catch (err) {
        console.error("❌ Erreur stats globales:", err);
      }

      // 2. Évolution
      try {
        const evolutionResponse = await api.get('/statistiques/evolution', { params: { periode } });
        const data = evolutionResponse.data;
        
        setGlucoseData({
          x: data.mois || ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin"],
          y: data.glycemie || [1.6, 1.5, 1.4, 1.3, 1.2, 1.1]
        });
        
        setHba1cData({
          x: data.mois || ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin"],
          y: data.hba1c || [8.5, 8.2, 7.9, 7.6, 7.3, 7.0]
        });
      } catch (err) {
        console.error("❌ Erreur évolution:", err);
      }

      // 3. Répartition par âge
      try {
        const ageResponse = await api.get('/statistiques/repartition-age');
        const data = ageResponse.data;
        
        setAgeData(data.tranches || [
          { age: '20-30', count: 0 },
          { age: '31-40', count: 0 },
          { age: '41-50', count: 0 },
          { age: '51-60', count: 0 },
          { age: '61-70', count: 0 },
          { age: '71+', count: 0 }
        ]);
      } catch (err) {
        console.error("❌ Erreur répartition âge:", err);
      }

      // 4. Répartition diabète
      try {
        const diabeteResponse = await api.get('/statistiques/repartition-diabete');
        const data = diabeteResponse.data;
        
        setDiabeteTypeData(data.types || [
          { type: 'Type 2', value: 0, color: '#10B981' },
          { type: 'Type 1', value: 0, color: '#3B82F6' },
          { type: 'Gestationnel', value: 0, color: '#8B5CF6' }
        ]);
      } catch (err) {
        console.error("❌ Erreur répartition diabète:", err);
      }

      // 5. Démographiques
      try {
        const demoResponse = await api.get('/statistiques/demographiques');
        const data = demoResponse.data;
        
        setStatsDemographiques({
          ageMoyen: data.age_moyen || 0,
          hommesPourcentage: data.hommes_pourcentage || 50,
          femmesPourcentage: data.femmes_pourcentage || 50,
          imcMoyen: data.imc_moyen || 0,
          tensionMoyenne: data.tension_moyenne || "0/0",
          consultationsMoyennes: data.consultations_moyennes || 0
        });
      } catch (err) {
        console.error("❌ Erreur démographiques:", err);
      }

      // 6. Évolution mensuelle
      try {
        const mensuelleResponse = await api.get('/statistiques/evolution-mensuelle', { params: { periode } });
        const data = mensuelleResponse.data;
        
        setEvolutionMensuelle(data.mois || []);
      } catch (err) {
        console.error("❌ Erreur évolution mensuelle:", err);
      }

      // 7. Indicateurs performance
      try {
        const perfResponse = await api.get('/statistiques/indicateurs-performance');
        const data = perfResponse.data;
        
        setIndicateursPerformance(data.indicateurs || []);
      } catch (err) {
        console.error("❌ Erreur indicateurs:", err);
      }

      // 8. Insights IA
      try {
        const iaResponse = await api.get('/statistiques/insights-ia');
        const data = iaResponse.data;
        
        setInsightsIA(data.insights || [
          "Analyse en cours...",
          "Données insuffisantes pour des prédictions précises",
          "Continuez à saisir des données pour améliorer les insights"
        ]);
      } catch (err) {
        console.error("❌ Erreur insights IA:", err);
      }

    } catch (err) {
      console.error("❌ Erreur générale:", err);
      setError("Erreur lors du chargement des statistiques");
    } finally {
      setLoading(false);
    }
  };

  // Exporter les statistiques
  const exportStats = async () => {
    try {
      const response = await api.get('/statistiques/export', { 
        params: { periode },
        responseType: 'blob' 
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `statistiques_${periode}_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
    } catch (err) {
      console.error("❌ Erreur export:", err);
      alert("Erreur lors de l'export des statistiques");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-emerald-600 text-4xl mb-4"></i>
          <p className="text-gray-600">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  // Données pour les graphiques Plotly
  const plotGlucoseData = {
    x: glucoseData.x,
    y: glucoseData.y,
    type: 'scatter',
    mode: 'lines+markers',
    name: 'Glycémie moyenne',
    line: { color: '#10B981', width: 3 },
    marker: { size: 8 }
  };

  const plotHba1cData = {
    x: hba1cData.x,
    y: hba1cData.y,
    type: 'scatter',
    mode: 'lines+markers',
    name: 'HbA1c moyenne',
    yaxis: 'y2',
    line: { color: '#3B82F6', width: 3, dash: 'dash' },
    marker: { size: 8 }
  };

  const plotLayout = {
    autosize: true,
    margin: { t: 10, r: 50, b: 40, l: 50 },
    yaxis: { 
      title: 'Glycémie (g/L)',
      titlefont: { color: '#10B981' },
      tickfont: { color: '#10B981' }
    },
    yaxis2: {
      title: 'HbA1c (%)',
      titlefont: { color: '#3B82F6' },
      tickfont: { color: '#3B82F6' },
      overlaying: 'y',
      side: 'right'
    },
    showlegend: true,
    legend: { x: 0, y: 1.2, orientation: 'h' },
    hovermode: 'closest'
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
                <h1 className="ml-3 text-xl font-bold text-emerald-800">DiabCare - Statistiques</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold">
                    {user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {user?.role === 'admin' ? 'Admin' : 
                     user?.role === 'medecin' ? `Dr. ${user?.nom}` : `Inf. ${user?.nom}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user?.role === 'admin' ? 'Administrateur' : 
                     user?.role === 'medecin' ? 'Médecin' : 'Infirmier'}
                  </p>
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
                  fetchAllStats();
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Réessayer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenu principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Barre de contrôle */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Analyse Statistique</h2>
              <p className="text-gray-600">Données agrégées de tous les patients</p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <select
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="1mois">1 mois</option>
                <option value="3mois">3 mois</option>
                <option value="6mois">6 mois</option>
                <option value="1an">1 an</option>
                <option value="tout">Tout</option>
              </select>
              
              <select
                value={typeGraphique}
                onChange={(e) => setTypeGraphique(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="glycemie">Glycémie</option>
                <option value="hba1c">HbA1c</option>
                <option value="evolution">Évolution</option>
                <option value="comparaison">Comparaison</option>
              </select>
              
              <button 
                onClick={exportStats}
                className="flex items-center px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
              >
                <i className="fas fa-download mr-2"></i>
                Exporter
              </button>
            </div>
          </div>
        </div>

        {/* KPI Principaux */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {kpiData.map((kpi, index) => (
            <div key={index} className="bg-white rounded-xl shadow p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-gray-600">{kpi.title}</p>
                  <p className="text-2xl font-bold mt-2">{kpi.value}</p>
                  <p className={`text-sm mt-1 ${
                    kpi.change.startsWith('+') ? 'text-green-600' : 
                    kpi.change.startsWith('-') ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {kpi.change}
                  </p>
                </div>
                <div className={`${kpi.color} w-10 h-10 rounded-lg flex items-center justify-center`}>
                  <i className={`${kpi.icon} text-white`}></i>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Graphiques principaux */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Graphique évolution */}
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800">Évolution des paramètres</h3>
              <span className="text-sm text-gray-500">{periode}</span>
            </div>
            <div className="h-80">
              <Plot
                data={[plotGlucoseData, plotHba1cData]}
                layout={plotLayout}
                config={{ responsive: true }}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>

          {/* Répartition par âge */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-6">Répartition par âge</h3>
            <div className="h-80">
              <Plot
                data={[{
                  x: ageData.map(d => d.age),
                  y: ageData.map(d => d.count),
                  type: 'bar',
                  marker: { color: '#10B981' },
                  name: 'Nombre de patients'
                }]}
                layout={{
                  autosize: true,
                  margin: { t: 10, r: 10, b: 40, l: 40 },
                  yaxis: { title: 'Nombre de patients' },
                  showlegend: false
                }}
                config={{ responsive: true }}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>
        </div>

        {/* Statistiques détaillées */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Camembert type diabète */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-6">Répartition par type de diabète</h3>
            <div className="h-64 flex flex-col items-center justify-center">
              <div className="relative w-48 h-48">
                {diabeteTypeData.map((item, index) => {
                  const total = diabeteTypeData.reduce((sum, d) => sum + d.value, 1);
                  const percentage = Math.round((item.value / total) * 100);
                  const size = Math.max(percentage * 1.5, 30);
                  const top = 50 - percentage/2;
                  const left = 50 - percentage/2;
                  
                  return (
                    <div 
                      key={index} 
                      className="absolute rounded-full"
                      style={{
                        width: `${size}px`,
                        height: `${size}px`,
                        top: `${top}%`,
                        left: `${left}%`,
                        border: `8px solid ${item.color}`,
                        opacity: 0.8
                      }}
                    ></div>
                  );
                })}
              </div>
              <div className="mt-6 space-y-2">
                {diabeteTypeData.map((item, index) => (
                  <div key={index} className="flex items-center">
                    <div 
                      className="w-4 h-4 rounded-full mr-3"
                      style={{ backgroundColor: item.color }}
                    ></div>
                    <span className="font-medium">{item.type}</span>
                    <span className="ml-auto font-bold">{item.value} patients</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Statistiques démographiques */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-6">Statistiques démographiques</h3>
            <div className="space-y-6">
              <div>
                <p className="text-sm text-gray-600 mb-2">Répartition par genre</p>
                <div className="flex h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="bg-blue-500"
                    style={{ width: `${statsDemographiques.hommesPourcentage}%` }}
                  ></div>
                  <div 
                    className="bg-pink-500"
                    style={{ width: `${statsDemographiques.femmesPourcentage}%` }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    <span className="text-sm">Hommes: {statsDemographiques.hommesPourcentage}%</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-pink-500 rounded-full mr-2"></div>
                    <span className="text-sm">Femmes: {statsDemographiques.femmesPourcentage}%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Âge moyen</p>
                  <p className="text-2xl font-bold mt-1">{statsDemographiques.ageMoyen} ans</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">IMC moyen</p>
                  <p className="text-2xl font-bold mt-1">{statsDemographiques.imcMoyen}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Tension artérielle moyenne</p>
                <p className="text-2xl font-bold">{statsDemographiques.tensionMoyenne}</p>
              </div>
            </div>
          </div>

          {/* Évolution mensuelle */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-6">Évolution mensuelle</h3>
            <div className="space-y-4 max-h-80 overflow-y-auto">
              {evolutionMensuelle.length > 0 ? (
                evolutionMensuelle.map((item, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{item.mois || `Mois ${index+1}`}</p>
                        <p className="text-sm text-gray-600">{item.consultations || 0} consultations</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold">{item.patients || 0}</p>
                        <p className="text-sm text-gray-600">patients</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">Aucune donnée disponible</p>
              )}
            </div>
          </div>
        </div>

        {/* Tableau des indicateurs */}
        <div className="bg-white rounded-xl shadow overflow-hidden mb-8">
          <div className="p-6 border-b">
            <h3 className="font-bold text-gray-800">Indicateurs de performance</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Indicateur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Valeur actuelle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cible</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Écart</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {indicateursPerformance.length > 0 ? (
                  indicateursPerformance.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-3 ${
                            item.indicateur?.includes("Glycémie") ? "bg-emerald-500" :
                            item.indicateur?.includes("HbA1c") ? "bg-blue-500" :
                            item.indicateur?.includes("Observance") ? "bg-amber-500" :
                            "bg-cyan-500"
                          }`}></div>
                          {item.indicateur || "Indicateur"}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-medium">{item.actuel || "0"}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">{item.cible || "N/A"}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs ${
                          (item.ecart || "").startsWith('+') ? 'bg-red-100 text-red-700' : 
                          (item.ecart || "").startsWith('-') ? 'bg-green-100 text-green-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {item.ecart || "0"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-xl ${
                          item.tendance === '↑' ? 'text-green-600' :
                          item.tendance === '↓' ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {item.tendance || '→'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      Aucun indicateur disponible
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Insights IA */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl shadow p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-bold mb-2">Insights Intelligence Artificielle</h3>
              <p className="text-emerald-100 mb-4">
                Analyse prédictive basée sur les données disponibles
              </p>
              <div className="space-y-3">
                {insightsIA.map((insight, index) => (
                  <div key={index} className="flex items-center">
                    <i className="fas fa-lightbulb mr-3"></i>
                    <span>{insight}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden md:block">
              <div className="w-32 h-32 bg-white/20 rounded-full flex items-center justify-center">
                <i className="fas fa-brain text-white text-4xl"></i>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Statistiques;