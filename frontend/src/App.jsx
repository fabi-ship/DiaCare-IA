// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Import de toutes les pages
import Connexion from './components/Connexion';
import Inscription from './components/Inscription';
import Dashboard from './components/Dashboard';
import ListePatients from './components/ListePatients';
import CreationPatient from './components/CreationPatient';
import DetailPatient from './components/DetailPatient';
import EditionPatient from './components/EditionPatient';
import Alertes from './components/Alertes';
import Rapports from './components/Rapports';
import Statistiques from './components/Statistiques';
import Utilisateurs from './components/Utilisateurs';
import ProfilUser from './components/ProfilUser';
import RendezVous from './components/Rdv';
import Admin from './components/Admin';

// Fonction utilitaire pour vérifier l'authentification
const isAuthenticated = () => {
  return localStorage.getItem('diabcare_token') && localStorage.getItem('diabcare_user');
};

// Fonction pour vérifier le rôle
const getUserRole = () => {
  return localStorage.getItem('userRole');
};

// Composant de route protégée simplifié
const ProtectedRoute = ({ children, requiredRole }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/connexion" replace />;
  }

  if (requiredRole) {
    const userRole = getUserRole();
    if (userRole !== requiredRole) {
      // Rediriger vers une page appropriée selon le rôle
      if (userRole === 'admin') {
        return <Navigate to="/admin" replace />;
      } else if (userRole === 'medecin' || userRole === 'infirmier') {
        return <Navigate to="/dashboard" replace />;
      } else {
        return <Navigate to="/connexion" replace />;
      }
    }
  }

  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Page par défaut */}
        <Route path="/" element={<Connexion />} />
        <Route path="/connexion" element={<Connexion />} />
        
        {/* Inscription */}
        <Route path="/inscription" element={<Inscription />} />
        
        {/* Pages protégées - Tous utilisateurs connectés */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        
        {/* Pages pour médecins et infirmiers */}
        <Route path="/listePatients" element={
          <ProtectedRoute requiredRole="medecin">
            <ListePatients />
          </ProtectedRoute>
        } />
        
        <Route path="/creationPatient" element={
          <ProtectedRoute requiredRole="medecin">
            <CreationPatient />
          </ProtectedRoute>
        } />
        
        <Route path="/detailPatient/:id" element={
          <ProtectedRoute requiredRole="medecin">
            <DetailPatient />
          </ProtectedRoute>
        } />
        
        <Route path="/editionPatient/:id" element={
          <ProtectedRoute requiredRole="medecin">
            <EditionPatient />
          </ProtectedRoute>
        } />
        
        {/* Pages communes */}
        <Route path="/alertes" element={
          <ProtectedRoute>
            <Alertes />
          </ProtectedRoute>
        } />
        
        <Route path="/rapports" element={
          <ProtectedRoute>
            <Rapports />
          </ProtectedRoute>
        } />
        
        <Route path="/statistiques" element={
          <ProtectedRoute>
            <Statistiques />
          </ProtectedRoute>
        } />
        
        <Route path="/profilUser" element={
          <ProtectedRoute>
            <ProfilUser />
          </ProtectedRoute>
        } />
        
        <Route path="/rdv" element={
          <ProtectedRoute>
            <RendezVous />
          </ProtectedRoute>
        } />
        
        {/* Page admin seulement */}
        <Route path="/admin" element={
          <ProtectedRoute requiredRole="admin">
            <Admin />
          </ProtectedRoute>
        } />
        
        <Route path="/utilisateurs" element={
          <ProtectedRoute requiredRole="admin">
            <Utilisateurs />
          </ProtectedRoute>
        } />
        
        {/* Alias */}
        <Route path="/patients" element={
          <ProtectedRoute requiredRole="medecin">
            <ListePatients />
          </ProtectedRoute>
        } />
        
        <Route path="/nouveau-patient" element={
          <ProtectedRoute requiredRole="medecin">
            <CreationPatient />
          </ProtectedRoute>
        } />
        
        <Route path="/calendrier" element={
          <ProtectedRoute>
            <RendezVous />
          </ProtectedRoute>
        } />
        
        <Route path="/mon-profil" element={
          <ProtectedRoute>
            <ProfilUser />
          </ProtectedRoute>
        } />
        
        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-800 mb-4">404</h1>
              <p className="text-gray-600 mb-6">Page non trouvée</p>
              <a href="/" className="text-emerald-600 hover:text-emerald-700 font-medium">
                Retour à l'accueil
              </a>
            </div>
          </div>
        } />
      </Routes>
    </Router>
  );
}

export default App;