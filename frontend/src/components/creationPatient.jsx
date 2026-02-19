import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';

const CreationPatient = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [infirmiers, setInfirmiers] = useState([]);
  
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    dateNaissance: "",
    genre: "",
    telephone: "",
    email: "",
    adresse: "",
    profession: "",
    situationFamiliale: "",
    dateDiagnostic: "",
    typeDiabete: "",
    infirmierAssigné: "",
    poids: "",
    taille: "",
    glycemieJeune: "",
    glycemiePostPrandiale: "",
    hba1c: "",
    tensionArterielle: "",
    frequenceCardiaque: "",
    observations: ""
  });

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const userData = JSON.parse(userStr);
        setUser(userData);
      } catch (e) {
        console.error("Erreur parsing user:", e);
      }
    }
    fetchInfirmiers();
  }, []);

  const fetchInfirmiers = async () => {
    try {
      const response = await api.get('/admin/users?role=infirmier');
      setInfirmiers(response.data.users || []);
    } catch (err) {
      console.error("Erreur chargement infirmiers:", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      if (!formData.nom || !formData.prenom || !formData.dateNaissance || !formData.genre || !formData.telephone || !formData.adresse) {
        throw new Error("Veuillez remplir tous les champs obligatoires");
      }
      if (!formData.dateDiagnostic || !formData.typeDiabete) {
        throw new Error("Veuillez remplir la date de diagnostic et le type de diabète");
      }

      const patientData = {
  nom: formData.nom,
  prenom: formData.prenom,
  date_naissance: formData.dateNaissance,
  genre: formData.genre === "M" ? "Masculin" : "Féminin", 
  telephone: formData.telephone ? `+237 ${formData.telephone}` : null,
  email: formData.email || null,
  adresse: formData.adresse,
  profession: formData.profession || null,
  situation_familiale: formData.situationFamiliale || null,
  date_diagnostic: formData.dateDiagnostic,
  type_diabete: formData.typeDiabete,
  id_medecin_referent: user?.id,
  notes_medicales: formData.observations || null
};

      const response = await api.post('/patients', patientData);
      const newPatient = response.data.patient;
      
      if (formData.infirmierAssigné && formData.infirmierAssigné !== "aucun") {
        try {
          await api.post(`/patients/${newPatient.id_patient}/assign`, {
            infirmier_id: parseInt(formData.infirmierAssigné)
          });
        } catch (err) {
          console.error("Erreur assignation:", err);
        }
      }

      if (formData.poids || formData.taille || formData.glycemieJeune || formData.hba1c) {
        const paramsData = {
          poids: formData.poids ? parseFloat(formData.poids) : null,
          taille: formData.taille ? parseFloat(formData.taille) : null,
          glycemie_a_jeun: formData.glycemieJeune ? parseFloat(formData.glycemieJeune) : null,
          glycemie_post_prandiale: formData.glycemiePostPrandiale ? parseFloat(formData.glycemiePostPrandiale) : null,
          hba1c: formData.hba1c ? parseFloat(formData.hba1c) : null,
          tension_systolique: formData.tensionArterielle ? parseInt(formData.tensionArterielle.split('/')[0]) : null,
          tension_diastolique: formData.tensionArterielle ? parseInt(formData.tensionArterielle.split('/')[1]) : null,
          frequence_cardiaque: formData.frequenceCardiaque ? parseInt(formData.frequenceCardiaque) : null,
          notes: "Premières mesures"
        };
        await api.post(`/patients/${newPatient.id_patient}/parameters`, paramsData);
      }

      alert("✅ Patient créé avec succès !");
      navigate(`/detailPatient/${newPatient.id_patient}`);
      
    } catch (err) {
      console.error("Erreur:", err);
      setError(err.response?.data?.error || err.message || "Erreur lors de la création");
    } finally {
      setIsSubmitting(false);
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

  const calculateIMC = () => {
    if (!formData.poids || !formData.taille) return null;
    const poids = parseFloat(formData.poids);
    const taille = parseFloat(formData.taille) / 100;
    if (taille === 0) return null;
    const imc = poids / (taille * taille);
    return imc.toFixed(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header avec logo */}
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
                <h1 className="ml-3 text-xl font-bold text-emerald-800">DiabCare</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">
                  {user?.prenom?.charAt(0)}{user?.nom?.charAt(0)}
                </span>
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-medium">
                  {user?.role === 'admin' ? 'Admin' : user?.role === 'medecin' ? `Dr. ${user?.nom}` : `Inf. ${user?.nom}`}
                </p>
                <p className="text-xs text-gray-500">
                  {user?.role === 'admin' ? 'Administrateur' : user?.role === 'medecin' ? 'Médecin' : 'Infirmier'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stepper */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3].map((stepNumber) => (
              <div key={stepNumber} className="flex flex-col items-center">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center
                  ${step >= stepNumber ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white' : 'bg-gray-200 text-gray-400'}
                `}>
                  {step > stepNumber ? <i className="fas fa-check"></i> : <span className="font-bold">{stepNumber}</span>}
                </div>
                <span className="mt-2 text-sm">
                  {stepNumber === 1 && "Informations"}
                  {stepNumber === 2 && "Médical"}
                  {stepNumber === 3 && "Paramètres"}
                </span>
              </div>
            ))}
            <div className="flex-1 h-1 bg-gray-200 mx-4 mt-5">
              <div 
                className="h-1 bg-gradient-to-r from-emerald-600 to-teal-600 transition-all"
                style={{ width: `${((step - 1) / 2) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Message d'erreur */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Formulaire */}
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                {step === 1 && "Informations personnelles"}
                {step === 2 && "Informations médicales"}
                {step === 3 && "Paramètres initiaux"}
              </h2>
              <p className="text-gray-600 mt-1">
                {step === 1 && "Renseignez les informations de base du patient"}
                {step === 2 && "Détails médicaux et antécédents"}
                {step === 3 && "Premières mesures et observations"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Étape {step} sur 3</p>
              {formData.dateNaissance && step === 1 && (
                <p className="text-sm text-gray-700">Âge: {calculateAge(formData.dateNaissance)} ans</p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Étape 1 */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-user mr-2 text-emerald-600"></i>Nom *
                    </label>
                    <input type="text" name="nom" required value={formData.nom} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="Ndongo" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-user mr-2 text-emerald-600"></i>Prénom *
                    </label>
                    <input type="text" name="prenom" required value={formData.prenom} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="Jean" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-calendar-alt mr-2 text-emerald-600"></i>Date naissance *
                    </label>
                    <input type="date" name="dateNaissance" required value={formData.dateNaissance} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-venus-mars mr-2 text-emerald-600"></i>Genre *
                    </label>
                    <select name="genre" required value={formData.genre} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                      <option value="">Sélectionner</option>
                      <option value="M">Masculin</option>
                      <option value="F">Féminin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-phone mr-2 text-emerald-600"></i>Téléphone *
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+237</span>
                      <input type="tel" name="telephone" required value={formData.telephone} onChange={handleInputChange} 
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-emerald-500" 
                        placeholder="6XX XXX XXX" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-envelope mr-2 text-emerald-600"></i>Email
                  </label>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} 
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                    placeholder="jean.ndongo@email.cm" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-home mr-2 text-emerald-600"></i>Adresse *
                  </label>
                  <textarea name="adresse" required value={formData.adresse} onChange={handleInputChange} 
                    rows="2" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                    placeholder="Yaoundé, Cameroun" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-briefcase mr-2 text-emerald-600"></i>Profession
                    </label>
                    <input type="text" name="profession" value={formData.profession} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="Enseignant..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-users mr-2 text-emerald-600"></i>Situation familiale
                    </label>
                    <select name="situationFamiliale" value={formData.situationFamiliale} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                      <option value="">Sélectionner</option>
                      <option value="Célibataire">Célibataire</option>
                      <option value="Marié(e)">Marié(e)</option>
                      <option value="Divorcé(e)">Divorcé(e)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Étape 2 */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-calendar-check mr-2 text-emerald-600"></i>Date diagnostic *
                    </label>
                    <input type="date" name="dateDiagnostic" required value={formData.dateDiagnostic} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-stethoscope mr-2 text-emerald-600"></i>Type diabète *
                    </label>
                    <select name="typeDiabete" required value={formData.typeDiabete} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                      <option value="">Sélectionner</option>
                      <option value="Type 1">Type 1</option>
                      <option value="Type 2">Type 2</option>
                      <option value="Gestationnel">Gestationnel</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-user-md mr-2 text-emerald-600"></i>Médecin référent
                    </label>
                    <input type="text" value={`Dr. ${user?.prenom} ${user?.nom} (vous)`} disabled 
                      className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-user-nurse mr-2 text-emerald-600"></i>Infirmier assigné
                    </label>
                    <select name="infirmierAssigné" value={formData.infirmierAssigné} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                      <option value="aucun">-- Aucun infirmier --</option>
                      {infirmiers.map(inf => (
                        <option key={inf.id_utilisateur} value={inf.id_utilisateur}>
                          Inf. {inf.prenom} {inf.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Étape 3 */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-weight mr-2 text-emerald-600"></i>Poids (kg) *
                    </label>
                    <input type="number" step="0.1" name="poids" required value={formData.poids} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="82.5" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-ruler-vertical mr-2 text-emerald-600"></i>Taille (cm) *
                    </label>
                    <input type="number" name="taille" required value={formData.taille} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="175" />
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">IMC</p>
                    <p className="text-2xl font-bold">{calculateIMC() || "---"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-tint mr-2 text-emerald-600"></i>Glycémie à jeun
                    </label>
                    <input type="number" step="0.1" name="glycemieJeune" value={formData.glycemieJeune} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="1.8" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-tint mr-2 text-emerald-600"></i>Glycémie post-prandiale
                    </label>
                    <input type="number" step="0.1" name="glycemiePostPrandiale" value={formData.glycemiePostPrandiale} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="2.3" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-vial mr-2 text-emerald-600"></i>HbA1c (%)
                    </label>
                    <input type="number" step="0.1" name="hba1c" value={formData.hba1c} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="8.5" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-heartbeat mr-2 text-emerald-600"></i>Tension
                    </label>
                    <input type="text" name="tensionArterielle" value={formData.tensionArterielle} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="140/90" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <i className="fas fa-heart mr-2 text-emerald-600"></i>Fréquence cardiaque
                    </label>
                    <input type="number" name="frequenceCardiaque" value={formData.frequenceCardiaque} onChange={handleInputChange} 
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                      placeholder="78" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-clipboard mr-2 text-emerald-600"></i>Observations
                  </label>
                  <textarea name="observations" value={formData.observations} onChange={handleInputChange} 
                    rows="4" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" 
                    placeholder="Notes importantes..." />
                </div>
              </div>
            )}

            {/* Boutons */}
            <div className="flex justify-between pt-8 mt-8 border-t">
              <div>
                {step > 1 && (
                  <button type="button" onClick={() => setStep(step - 1)} 
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">
                    <i className="fas fa-arrow-left mr-2"></i>Retour
                  </button>
                )}
              </div>
              <div className="flex space-x-3">
                <Link to="/listePatients" 
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">
                  Annuler
                </Link>
                <button type="submit" disabled={isSubmitting} 
                  className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50">
                  {isSubmitting ? (
                    <><i className="fas fa-spinner fa-spin mr-2"></i>Traitement...</>
                  ) : step < 3 ? (
                    <>Continuer <i className="fas fa-arrow-right ml-2"></i></>
                  ) : (
                    <><i className="fas fa-save mr-2"></i>Créer le patient</>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Résumé */}
        {step === 3 && (
          <div className="mt-8 bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-4">Résumé</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Patient</p>
                <p className="text-lg font-bold mt-1">{formData.prenom} {formData.nom}</p>
                <p className="text-sm text-gray-600">
                  {formData.dateNaissance && `${calculateAge(formData.dateNaissance)} ans`}
                  {formData.genre && ` • ${formData.genre === 'M' ? 'Homme' : 'Femme'}`}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Diabète</p>
                <p className="text-lg font-bold mt-1">{formData.typeDiabete}</p>
                <p className="text-sm text-gray-600">Diagnostic: {formData.dateDiagnostic}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Médecin</p>
                <p className="text-lg font-bold mt-1">Dr. {user?.prenom} {user?.nom}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreationPatient;