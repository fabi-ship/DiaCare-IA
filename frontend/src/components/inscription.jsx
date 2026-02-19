import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';

const Inscription = () => {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    hopital: "",
    specialite: "",
    role: "medecin",
    matricule: "",
    password: "",
    confirmPassword: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const hopitauxCameroun = [
    "Hôpital Général de Yaoundé",
    "Hôpital Central de Yaoundé",
    "Hôpital Laquintinie de Douala",
    "Hôpital Général de Douala",
    "CHU de Yaoundé",
    "CHU de Douala",
    "Centre Médical de la Caisse",
    "Clinique de la Cathédrale",
    "Centre Hospitalier d'Essos",
    "Hôpital Protestant de Ngaoundéré",
    "Autre établissement",
  ];

  const specialites = [
    "Endocrinologie-Diabétologie",
    "Médecine Générale",
    "Médecine Interne",
    "Cardiologie",
    "Néphrologie",
    "Infirmier(ère) Diplômé(e)",
    "Infirmier(ère) Spécialisé(e)",
    "Autre",
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    if (formData.password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }

    // Validation email professionnel
    if (!formData.email.includes('@') || !formData.email.includes('.')) {
      setError("Veuillez entrer un email professionnel valide");
      return;
    }

    // Validation téléphone
    const phoneRegex = /^[6-8][0-9]{8}$/;
    if (!phoneRegex.test(formData.telephone)) {
      setError("Le numéro de téléphone doit commencer par 6,7 ou 8 et contenir 9 chiffres");
      return;
    }

    setIsLoading(true);

    try {
      // Préparer les données pour l'API
      const demandeData = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        telephone: formData.telephone,
        hopital: formData.hopital,
        specialite: formData.specialite,
        role: formData.role,
        matricule: formData.matricule || null,
        // Note: Le mot de passe n'est pas envoyé à l'API pour la demande
        // car l'admin générera un mot de passe temporaire après validation
      };

      // Appel API pour créer la demande de compte
      const response = await api.post('/auth/register', demandeData);
      
      setSuccess(true);

      // Redirection après succès
      setTimeout(() => {
        navigate("/connexion");
      }, 3000);
      
    } catch (err) {
      console.error("Erreur inscription:", err);
      
      // Gestion des erreurs API
      if (err.response) {
        const message = err.response.data.error || err.response.data.message;
        
        if (err.response.status === 400) {
          setError(message || "Données invalides. Vérifiez votre formulaire.");
        } else if (err.response.status === 409) {
          setError("Cet email est déjà utilisé. Veuillez vous connecter ou utiliser un autre email.");
        } else {
          setError(message || "Une erreur est survenue lors de l'envoi de la demande");
        }
      } else if (err.request) {
        setError("Impossible de contacter le serveur. Vérifiez votre connexion.");
      } else {
        setError(err.message || "Une erreur est survenue. Veuillez réessayer.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header avec navigation */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center space-x-3">
            <Link
              to="/connexion"
              className="text-emerald-600 hover:text-emerald-700"
            >
              <i className="fas fa-arrow-left text-lg"></i>
            </Link>
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                <i className="fas fa-heartbeat text-white text-xl"></i>
              </div>
              <span className="text-2xl font-bold text-emerald-800">
                DiabCare
              </span>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            <span className="hidden sm:inline">
              Plateforme de suivi diabétique - CFPD-ISGD
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* En-tête */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  Demande de Compte Professionnel
                </h1>
                <p className="text-emerald-100">
                  Formulaire réservé aux professionnels de santé du Cameroun
                </p>
              </div>
              <div className="mt-4 md:mt-0">
                <span className="inline-flex items-center px-4 py-2 bg-white/20 rounded-full text-white text-sm">
                  <i className="fas fa-shield-alt mr-2"></i>
                  Demande sécurisée
                </span>
              </div>
            </div>
          </div>

          {/* Contenu principal */}
          <div className="p-8">
            {success ? (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 rounded-full mb-6">
                  <i className="fas fa-check text-emerald-600 text-3xl"></i>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                  Demande envoyée avec succès !
                </h2>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Votre demande de compte professionnel a été transmise à
                  l'administrateur. Vous recevrez un email de confirmation
                  sous 24-48 heures avec vos identifiants de connexion.
                </p>
                <div className="animate-pulse">
                  <p className="text-sm text-gray-500">
                    Redirection vers la page de connexion...
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Instructions */}
                <div className="mb-8 p-6 bg-blue-50 rounded-xl border border-blue-100">
                  <div className="flex items-start">
                    <i className="fas fa-info-circle text-blue-500 text-xl mt-1 mr-3"></i>
                    <div>
                      <h3 className="font-semibold text-blue-800 mb-2">
                        Information importante
                      </h3>
                      <ul className="text-blue-700 text-sm space-y-1">
                        <li>
                          • Ce formulaire est exclusivement réservé aux
                          professionnels de santé exerçant au Cameroun
                        </li>
                        <li>
                          • Toutes les informations seront vérifiées par
                          l'administration
                        </li>
                        <li>
                          • L'accès à la plateforme est gratuit pour les
                          établissements partenaires du CFPD-ISGD
                        </li>
                        <li>
                          • Vous recevrez vos identifiants par email après
                          validation
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
                    <i className="fas fa-exclamation-triangle text-red-600 mt-1 mr-3"></i>
                    <div className="flex-1">
                      <p className="text-red-800 font-medium mb-1">Erreur</p>
                      <p className="text-red-600 text-sm">{error}</p>
                    </div>
                    <button 
                      onClick={() => setError("")}
                      className="text-red-400 hover:text-red-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                )}

                {/* Formulaire */}
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Section 1 : Informations personnelles */}
                  <div className="border-b border-gray-200 pb-6">
                    <h3 className="text-lg font-semibold text-emerald-700 mb-4 flex items-center">
                      <i className="fas fa-user-md mr-2"></i>
                      Informations personnelles
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-user mr-2"></i>
                          Nom *
                        </label>
                        <input
                          type="text"
                          name="nom"
                          required
                          value={formData.nom}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="Votre nom"
                          disabled={isLoading}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-user mr-2"></i>
                          Prénom *
                        </label>
                        <input
                          type="text"
                          name="prenom"
                          required
                          value={formData.prenom}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="Votre prénom"
                          disabled={isLoading}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-envelope mr-2"></i>
                          Email professionnel *
                        </label>
                        <input
                          type="email"
                          name="email"
                          required
                          value={formData.email}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="nom@etablissement.cm"
                          disabled={isLoading}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-phone mr-2"></i>
                          Téléphone *
                        </label>
                        <div className="flex">
                          <span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                            +237
                          </span>
                          <input
                            type="tel"
                            name="telephone"
                            required
                            value={formData.telephone}
                            onChange={handleChange}
                            className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                            placeholder="6XX XXX XXX"
                            disabled={isLoading}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Format: 6XXXXXXXX</p>
                      </div>
                    </div>
                  </div>

                  {/* Section 2 : Informations professionnelles */}
                  <div className="border-b border-gray-200 pb-6">
                    <h3 className="text-lg font-semibold text-emerald-700 mb-4 flex items-center">
                      <i className="fas fa-briefcase-medical mr-2"></i>
                      Informations professionnelles
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-hospital mr-2"></i>
                          Établissement de santé *
                        </label>
                        <select
                          name="hopital"
                          required
                          value={formData.hopital}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          disabled={isLoading}
                        >
                          <option value="">Sélectionnez un établissement</option>
                          {hopitauxCameroun.map((hopital, index) => (
                            <option key={index} value={hopital}>
                              {hopital}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-graduation-cap mr-2"></i>
                          Spécialité / Fonction *
                        </label>
                        <select
                          name="specialite"
                          required
                          value={formData.specialite}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          disabled={isLoading}
                        >
                          <option value="">Sélectionnez votre spécialité</option>
                          {specialites.map((spec, index) => (
                            <option key={index} value={spec}>
                              {spec}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-user-tag mr-2"></i>
                          Rôle demandé *
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { value: "medecin", label: "Médecin", icon: "fa-user-md" },
                            { value: "infirmier", label: "Infirmier", icon: "fa-user-nurse" },
                            { value: "admin", label: "Admin", icon: "fa-cogs" },
                          ].map((role) => (
                            <label
                              key={role.value}
                              className={`flex flex-col items-center justify-center p-4 border rounded-lg cursor-pointer transition-all ${
                                formData.role === role.value
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "border-gray-200 hover:border-emerald-300"
                              } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <input
                                type="radio"
                                name="role"
                                value={role.value}
                                checked={formData.role === role.value}
                                onChange={handleChange}
                                className="hidden"
                                disabled={isLoading}
                              />
                              <i className={`fas ${role.icon} text-xl mb-2 ${
                                formData.role === role.value
                                  ? "text-emerald-600"
                                  : "text-gray-400"
                              }`}></i>
                              <span className="text-sm font-medium">{role.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-id-card mr-2"></i>
                          Matricule / N° d'ordre
                        </label>
                        <input
                          type="text"
                          name="matricule"
                          value={formData.matricule}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="Optionnel - pour vérification"
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3 : Sécurité */}
                  <div>
                    <h3 className="text-lg font-semibold text-emerald-700 mb-4 flex items-center">
                      <i className="fas fa-lock mr-2"></i>
                      Création du mot de passe
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-key mr-2"></i>
                          Mot de passe *
                        </label>
                        <input
                          type="password"
                          name="password"
                          required
                          value={formData.password}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="Minimum 8 caractères"
                          disabled={isLoading}
                        />
                        <div className="mt-2 text-xs text-gray-500">
                          <p className="flex items-center">
                            <i className="fas fa-check-circle mr-1"></i>
                            Doit contenir au moins 8 caractères
                          </p>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <i className="fas fa-redo mr-2"></i>
                          Confirmer le mot de passe *
                        </label>
                        <input
                          type="password"
                          name="confirmPassword"
                          required
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                          placeholder="Retapez votre mot de passe"
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Consentement */}
                  <div className="p-6 bg-gray-50 rounded-xl">
                    <div className="flex items-start">
                      <input
                        type="checkbox"
                        id="consent"
                        required
                        className="mt-1 h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                        disabled={isLoading}
                      />
                      <label htmlFor="consent" className="ml-3 text-sm text-gray-700">
                        <span className="font-semibold">J'accepte les conditions suivantes :</span>
                        <ul className="mt-2 space-y-1 text-gray-600">
                          <li>• Je certifie être un professionnel de santé exerçant au Cameroun</li>
                          <li>• Je m'engage à respecter la confidentialité des données patients</li>
                          <li>• J'accepte les conditions d'utilisation de la plateforme DiabCare</li>
                          <li>• Je comprends que mon accès sera validé par l'administrateur</li>
                        </ul>
                      </label>
                    </div>
                  </div>

                  {/* Boutons */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-6">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 flex justify-center items-center py-3 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium rounded-lg hover:from-emerald-700 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5"
                    >
                      {isLoading ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Envoi en cours...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-paper-plane mr-2"></i>
                          Soumettre la demande
                        </>
                      )}
                    </button>
                    <Link
                      to="/connexion"
                      className={`flex-1 flex justify-center items-center py-3 px-6 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all ${
                        isLoading ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <i className="fas fa-times mr-2"></i>
                      Annuler
                    </Link>
                  </div>
                </form>

                {/* Note sur le mot de passe */}
                <div className="mt-6 text-center text-xs text-gray-500">
                  <p>
                    <i className="fas fa-info-circle mr-1"></i>
                    Le mot de passe que vous choisissez sera utilisé après validation de votre compte.
                    Vous pourrez le changer lors de votre première connexion.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Inscription;