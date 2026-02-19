import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';

const Connexion = () => {
  const [credentials, setCredentials] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Vérifier si déjà connecté
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    if (token && user) {
      const userData = JSON.parse(user);
      if (userData.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Validation basique
      if (!credentials.email || !credentials.password) {
        throw new Error("Veuillez remplir tous les champs");
      }

      // Appel API vers le backend
      const response = await api.post('/auth/login', {
        email: credentials.email,
        password: credentials.password
      });

      const data = response.data;

      // Stocker les informations dans localStorage
      localStorage.setItem('authToken', data.access_token);
      localStorage.setItem('userRole', data.user.role);
      localStorage.setItem('user', JSON.stringify(data.user));

      console.log(`✅ Connexion réussie en tant que ${data.user.role}`);

      // Redirection basée sur le rôle
      if (data.user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }

    } catch (err) {
      console.error("❌ Erreur connexion:", err);
      
      // Gestion des erreurs API
      if (err.response) {
        const message = err.response.data.error || err.response.data.message;
        
        if (err.response.status === 401) {
          setError("Email ou mot de passe incorrect");
        } else if (err.response.status === 403) {
          setError("Compte désactivé. Contactez l'administrateur.");
        } else if (err.response.status === 404) {
          setError("Utilisateur non trouvé");
        } else {
          setError(message || "Erreur de connexion");
        }
      } else if (err.request) {
        setError("Impossible de contacter le serveur. Vérifiez votre connexion.");
      } else {
        setError(err.message || "Une erreur est survenue");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center p-4">
      <div className="absolute top-6 left-6 flex items-center space-x-2">
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
            <i className="fas fa-heartbeat text-white text-xl"></i>
          </div>
          <span className="text-2xl font-bold text-emerald-800">DiabCare</span>
        </Link>
      </div>

      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header avec gradient médical */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
              <i className="fas fa-lock text-white text-2xl"></i>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Connexion Professionnelle
            </h1>
            <p className="text-emerald-100">
              Accès réservé aux professionnels de santé
            </p>
          </div>

          {/* Formulaire de connexion */}
          <div className="p-8">
            {/* Message d'erreur uniquement */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center">
                  <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
                  <p className="text-sm text-red-600 font-medium flex-1">{error}</p>
                  <button 
                    onClick={() => setError("")}
                    className="text-red-400 hover:text-red-600"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  <i className="fas fa-envelope mr-2"></i>
                  Email Professionnel
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="fas fa-envelope text-gray-400"></i>
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={credentials.email}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                    placeholder="votre.email@etablissement.cm"
                    disabled={isLoading}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  <i className="fas fa-key mr-2"></i>
                  Mot de passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="fas fa-lock text-gray-400"></i>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={credentials.password}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                    placeholder="••••••••"
                    disabled={isLoading}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <i className="fas fa-eye-slash text-gray-400 hover:text-gray-600"></i>
                    ) : (
                      <i className="fas fa-eye text-gray-400 hover:text-gray-600"></i>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                    disabled={isLoading}
                  />
                  <label
                    htmlFor="remember-me"
                    className="ml-2 block text-sm text-gray-700"
                  >
                    Se souvenir de moi
                  </label>
                </div>
                <div className="text-sm">
                  <Link
                    to="/mot-de-passe-oublie"
                    className="font-medium text-emerald-600 hover:text-emerald-500"
                  >
                    Mot de passe oublié ?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:-translate-y-0.5"
              >
                {isLoading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Connexion en cours...
                  </>
                ) : (
                  <>
                    <i className="fas fa-sign-in-alt mr-2"></i>
                    Se connecter
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="text-sm text-gray-600 text-center">
                <p>
                  Nouveau professionnel ?{" "}
                  <Link
                    to="/inscription"
                    className="font-medium text-emerald-600 hover:text-emerald-500"
                  >
                    <i className="fas fa-user-plus mr-1"></i>
                    Demander un compte
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Informations de sécurité */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <i className="fas fa-shield-alt text-emerald-500 mr-2"></i>
              <span>Connexion sécurisée SSL/TLS</span>
            </div>
            <div className="flex items-center">
              <i className="fas fa-user-md text-emerald-500 mr-2"></i>
              <span>Confidentialité médicale garantie</span>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">
             Accès strictement réservé aux
            professionnels autorisés.
          </p>
        </div>
      </div>

      {/* Décorations visuelles */}
      <div className="hidden lg:block absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-emerald-200 to-teal-200 rounded-full -translate-y-32 translate-x-32 opacity-20"></div>
      <div className="hidden lg:block absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-teal-100 to-emerald-100 rounded-full translate-y-48 -translate-x-48 opacity-30"></div>
    </div>
  );
};

// Fonctions utilitaires pour la gestion d'authentification
export const isAuthenticated = () => {
  return localStorage.getItem('authToken') && localStorage.getItem('user');
};

export const getCurrentUser = () => {
  const userData = localStorage.getItem('user');
  return userData ? JSON.parse(userData) : null;
};

export const getUserRole = () => {
  return localStorage.getItem('userRole');
};

export const logout = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  localStorage.removeItem('userRole');
  window.location.href = '/connexion';
};

export default Connexion;