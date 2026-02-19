// src/components/editionPatient.jsx
import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser } from './Connexion';

const EditionPatient = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    dateNaissance: "",
    genre: "",
    telephone: "",
    email: "",
    adresse: "",
    ville: "",
    profession: "",
    situationFamiliale: "",
    dateDiagnostic: "",
    typeDiabete: "",
    medecinReferent: "",
    infirmierAssigné: "",
    antecedentsFamiliaux: "",
    antecedentsPersonnels: "",
    allergies: "",
    traitementsActuels: "",
    notes: ""
  });

  const [medecins, setMedecins] = useState([]);
  const [infirmiers, setInfirmiers] = useState([]);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (!currentUser) {
      navigate('/connexion');
      return;
    }
    
    fetchData();
  }, [id]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log(`📡 Chargement du patient #${id} pour édition...`);
      
      // 1. Charger le patient
      let patientData = null;
      try {
        const response = await api.get(`/patients/${id}`);
        patientData = response.data.patient || response.data;
      } catch (err) {
        console.error("❌ Erreur chargement patient:", err);
        setError("Patient non trouvé");
        setLoading(false);
        return;
      }
      
      // Remplir le formulaire
      setFormData({
        nom: patientData.nom || "",
        prenom: patientData.prenom || "",
        dateNaissance: patientData.date_naissance || "",
        genre: patientData.genre || "",
        telephone: patientData.telephone || "",
        email: patientData.email || "",
        adresse: patientData.adresse || "",
        ville: patientData.ville || "",
        profession: patientData.profession || "",
        situationFamiliale: patientData.situation_familiale || "",
        dateDiagnostic: patientData.date_diagnostic || "",
        typeDiabete: patientData.type_diabete || "",
        medecinReferent: patientData.id_medecin_referent || "",
        infirmierAssigné: "",
        antecedentsFamiliaux: "",
        antecedentsPersonnels: "",
        allergies: "",
        traitementsActuels: "",
        notes: typeof patientData.notes_medicales === 'string' ? patientData.notes_medicales : ""
      });
      
      // 2. Charger les médecins
      try {
        const medResponse = await api.get('/admin/users?role=medecin');
        setMedecins(medResponse.data.users || []);
      } catch (err) {
        console.error("❌ Erreur chargement médecins:", err);
      }
      
      // 3. Charger les infirmiers
      try {
        const infResponse = await api.get('/admin/users?role=infirmier');
        setInfirmiers(infResponse.data.users || []);
      } catch (err) {
        console.error("❌ Erreur chargement infirmiers:", err);
      }
      
    } catch (err) {
      console.error("❌ Erreur générale:", err);
      setError("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    
    try {
      const patientData = {
        nom: formData.nom,
        prenom: formData.prenom,
        date_naissance: formData.dateNaissance,
        genre: formData.genre,
        telephone: formData.telephone,
        email: formData.email || null,
        adresse: formData.adresse,
        ville: formData.ville,
        profession: formData.profession || null,
        situation_familiale: formData.situationFamiliale || null,
        date_diagnostic: formData.dateDiagnostic,
        type_diabete: formData.typeDiabete,
        id_medecin_referent: formData.medecinReferent || null,
        notes_medicales: JSON.stringify({
          antecedents_familiaux: formData.antecedentsFamiliaux,
          antecedents_personnels: formData.antecedentsPersonnels,
          allergies: formData.allergies,
          traitements_actuels: formData.traitementsActuels,
          notes: formData.notes
        })
      };
      
      await api.put(`/patients/${id}`, patientData);
      
      alert("✅ Patient mis à jour avec succès !");
      navigate(`/detailPatient/${id}`);
      
    } catch (err) {
      console.error("❌ Erreur mise à jour:", err);
      setError(err.response?.data?.error || "Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  const calculateAge = (dateString) => {
    if (!dateString) return 0;
    const birthDate = new Date(dateString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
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
              <Link to={`/detailPatient/${id}`} className="text-emerald-600 hover:text-emerald-700">
                <i className="fas fa-arrow-left"></i>
              </Link>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-heartbeat text-white text-xl"></i>
                </div>
                <h1 className="ml-3 text-xl font-bold text-emerald-800">Modifier Patient</h1>
              </div>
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
      </header>

      {/* Message d'erreur */}
      {error && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
              <p className="text-red-800 flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800">
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Formulaire */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Modifier le patient</h2>
              <p className="text-gray-600 mt-1">Modifiez les informations du patient</p>
            </div>
            {formData.dateNaissance && (
              <p className="text-sm text-gray-700">Âge: {calculateAge(formData.dateNaissance)} ans</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informations personnelles */}
            <div className="border-b border-gray-200 pb-6">
              <h3 className="text-lg font-semibold text-emerald-700 mb-4">Informations personnelles</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom *</label>
                  <input type="text" name="nom" required value={formData.nom} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prénom *</label>
                  <input type="text" name="prenom" required value={formData.prenom} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date naissance *</label>
                  <input type="date" name="dateNaissance" required value={formData.dateNaissance} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Genre *</label>
                  <select name="genre" required value={formData.genre} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone *</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+237</span>
                    <input type="tel" name="telephone" required value={formData.telephone} onChange={handleInputChange} className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg" placeholder="6XX XXX XXX" />
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Adresse *</label>
                <textarea name="adresse" required value={formData.adresse} onChange={handleInputChange} rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ville</label>
                  <input type="text" name="ville" value={formData.ville} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Profession</label>
                  <input type="text" name="profession" value={formData.profession} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
              </div>
            </div>

            {/* Informations médicales */}
            <div className="border-b border-gray-200 pb-6">
              <h3 className="text-lg font-semibold text-emerald-700 mb-4">Informations médicales</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date diagnostic *</label>
                  <input type="date" name="dateDiagnostic" required value={formData.dateDiagnostic} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type diabète *</label>
                  <select name="typeDiabete" required value={formData.typeDiabete} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    <option value="">Sélectionner</option>
                    <option value="Type 1">Type 1</option>
                    <option value="Type 2">Type 2</option>
                    <option value="Gestationnel">Gestationnel</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Médecin référent</label>
                  <select name="medecinReferent" value={formData.medecinReferent} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    <option value="">Sélectionner</option>
                    {medecins.map(m => (
                      <option key={m.id_utilisateur} value={m.id_utilisateur}>Dr. {m.prenom} {m.nom}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Infirmier assigné</label>
                  <select name="infirmierAssigné" value={formData.infirmierAssigné} onChange={handleInputChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    <option value="">Sélectionner</option>
                    {infirmiers.map(i => (
                      <option key={i.id_utilisateur} value={i.id_utilisateur}>Inf. {i.prenom} {i.nom}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Antécédents familiaux</label>
                <textarea name="antecedentsFamiliaux" value={formData.antecedentsFamiliaux} onChange={handleInputChange} rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Antécédents personnels</label>
                <textarea name="antecedentsPersonnels" value={formData.antecedentsPersonnels} onChange={handleInputChange} rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Allergies</label>
                <textarea name="allergies" value={formData.allergies} onChange={handleInputChange} rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Traitements actuels</label>
                <textarea name="traitementsActuels" value={formData.traitementsActuels} onChange={handleInputChange} rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows="3" className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
              </div>
            </div>

            {/* Boutons */}
            <div className="flex space-x-3 pt-4">
              <Link to={`/detailPatient/${id}`} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 text-center">
                Annuler
              </Link>
              <button type="submit" disabled={saving} className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-medium disabled:opacity-50">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Enregistrement...</> : <><i className="fas fa-save mr-2"></i>Enregistrer</>}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default EditionPatient;