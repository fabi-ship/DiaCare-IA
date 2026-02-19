// src/components/profilUser.jsx
import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from '../services/api';
import { getCurrentUser, logout as authLogout } from './Connexion';

const ProfilUser = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState("informations");
  const [isEditing, setIsEditing] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  const [userData, setUserData] = useState({
    nom: "", prenom: "", email: "", telephone: "", role: "", specialite: "",
    hopital: "", matricule: "", dateEmbauche: "", derniereConnexion: "", statut: "",
    notificationsEmail: true, notificationsSMS: false, theme: "clair"
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [activites, setActivites] = useState([]);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    if (!currentUser) { navigate('/connexion'); return; }
    fetchUserData(currentUser.id);
    fetchUserActivity(currentUser.id);
  }, []);

  const fetchUserData = async (userId) => {
    setLoading(true); setError(null);
    try {
      const response = await api.get(`/admin/users/${userId}`);
      const user = response.data.user || response.data;
      setUserData({
        nom: user.nom || "", prenom: user.prenom || "", email: user.email || "",
        telephone: user.telephone || "", role: user.role === "medecin" ? "Médecin" : user.role === "infirmier" ? "Infirmier" : "Administrateur",
        specialite: user.specialite_nom || "", hopital: user.etablissement || "",
        matricule: user.matricule || "", dateEmbauche: user.date_embauche ? new Date(user.date_embauche).toLocaleDateString('fr-FR') : "",
        derniereConnexion: user.derniere_connexion ? new Date(user.derniere_connexion).toLocaleString('fr-FR') : "Jamais",
        statut: user.statut || "actif", notificationsEmail: true, notificationsSMS: false, theme: "clair"
      });
    } catch (err) { console.error(err); setError("Erreur de chargement"); } finally { setLoading(false); }
  };

  const fetchUserActivity = async (userId) => {
    try {
      const response = await api.get(`/admin/users/${userId}/activity?limit=10`);
      const logs = response.data.logs || [];
      setActivites(logs.map(log => ({
        id: log.id_log, action: log.type_action, date: new Date(log.date_action).toLocaleString('fr-FR'),
        ip: log.ip_adresse, details: log.details
      })));
    } catch (err) { console.error(err); setActivites([]); }
  };

  const handlePhotoUpload = (event) => {
    const file = event.target.files[0]; if (!file) return;
    if (!['image/jpeg','image/jpg','image/png','image/gif'].includes(file.type)) { alert('Format invalide'); return; }
    if (file.size > 5*1024*1024) { alert('Taille >5MB'); return; }
    setProfilePhoto(file);
    const reader = new FileReader(); reader.onloadend = () => setPhotoPreview(reader.result); reader.readAsDataURL(file);
  };

  const saveProfilePhoto = async () => {
    if (!profilePhoto) return;
    setIsUploading(true);
    try {
      const formData = new FormData(); formData.append('photo', profilePhoto);
      await api.post('/users/photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfilePhotoUrl(photoPreview); setProfilePhoto(null); alert('Photo mise à jour');
    } catch (err) { console.error(err); alert("Erreur upload"); } finally { setIsUploading(false); }
  };

  const removeProfilePhoto = async () => {
    try { await api.delete('/users/photo'); setProfilePhoto(null); setPhotoPreview(null); setProfilePhotoUrl(null); alert('Photo supprimée'); }
    catch (err) { console.error(err); alert("Erreur suppression"); }
  };

  const triggerFileInput = () => fileInputRef.current.click();

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setUserData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handlePasswordChange = (e) => setPasswordData({ ...passwordData, [e.target.name]: e.target.value });

  const handleSaveProfile = async () => {
    try {
      await api.put(`/admin/users/${user.id}`, {
        nom: userData.nom, prenom: userData.prenom, email: userData.email,
        telephone: userData.telephone, etablissement: userData.hopital
      });
      const updatedUser = { ...user, ...userData }; localStorage.setItem('user', JSON.stringify(updatedUser));
      alert("Profil mis à jour"); setIsEditing(false);
    } catch (err) { console.error(err); alert("Erreur mise à jour"); }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) { alert("Mots de passe différents"); return; }
    if (passwordData.newPassword.length < 8) { alert("Min 8 caractères"); return; }
    try {
      await api.post('/auth/change-password', {
        current_password: passwordData.currentPassword, new_password: passwordData.newPassword
      });
      alert("Mot de passe changé"); setShowChangePassword(false);
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) { console.error(err); alert(err.response?.data?.error || "Erreur"); }
  };

  const handleLogout = () => authLogout();

  if (loading) {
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
                <h1 className="ml-3 text-xl font-bold text-emerald-800">Mon Profil</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative"><i className="fas fa-bell text-gray-600 text-xl cursor-pointer"></i></div>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-600 mr-3"></i>
              <p className="text-red-800 flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800"><i className="fas fa-times"></i></button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header du profil */}
        <div className="bg-white rounded-xl shadow mb-6">
          <div className="p-8">
            <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
              {/* Photo */}
              <div className="relative group">
                <div className="relative">
                  {photoPreview || profilePhotoUrl ? (
                    <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg">
                      <img src={photoPreview || profilePhotoUrl} alt="Profil" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-32 h-32 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                      <span className="text-white text-4xl font-bold">{userData.prenom?.charAt(0)}{userData.nom?.charAt(0)}</span>
                    </div>
                  )}
                  <button onClick={triggerFileInput} className="absolute bottom-2 right-2 bg-emerald-500 p-2 rounded-full shadow-lg hover:bg-emerald-600">
                    <i className="fas fa-camera text-white"></i>
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/jpeg,image/jpg,image/png,image/gif" className="hidden" />
                </div>
                {isUploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
                    <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
                {profilePhoto && (
                  <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={saveProfilePhoto} disabled={isUploading} className="px-3 py-1 bg-emerald-500 text-white rounded-lg text-xs">Sauvegarder</button>
                    <button onClick={removeProfilePhoto} className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs">Supprimer</button>
                  </div>
                )}
              </div>

              {/* Infos */}
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-3xl font-bold text-gray-800">{userData.prenom} {userData.nom}</h2>
                <p className="text-gray-600 mt-2">{userData.specialite}</p>
                <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm">{userData.role}</span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">{userData.hopital}</span>
                  <span className={`px-3 py-1 rounded-full text-sm ${userData.statut === "actif" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {userData.statut === "actif" ? "Actif" : "Inactif"}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col space-y-3">
                <button onClick={() => setIsEditing(!isEditing)} className="flex items-center px-4 py-2 border border-emerald-300 text-emerald-700 rounded-lg">
                  <i className="fas fa-edit mr-2"></i>{isEditing ? "Annuler" : "Modifier"}
                </button>
                <button onClick={() => setShowChangePassword(true)} className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg">
                  <i className="fas fa-key mr-2"></i>Changer mot de passe
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex space-x-1 bg-white rounded-lg shadow p-1">
            {["informations", "securite", "activite", "preferences"].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-3 px-4 rounded-md font-medium ${activeTab === tab ? "bg-emerald-50 text-emerald-700" : "text-gray-600 hover:text-emerald-600"}`}>
                {tab === "informations" && "Informations"}
                {tab === "securite" && "Sécurité"}
                {tab === "activite" && "Activité"}
                {tab === "preferences" && "Préférences"}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow p-6">
          {activeTab === "informations" && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-800">Informations professionnelles</h3>
                {isEditing ? (
                  <button onClick={handleSaveProfile} className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg">
                    <i className="fas fa-save mr-2"></i>Enregistrer
                  </button>
                ) : (
                  <button onClick={() => setIsEditing(true)} className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg">
                    <i className="fas fa-edit mr-2"></i>Modifier
                  </button>
                )}
              </div>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Nom</label><input type="text" name="nom" value={userData.nom} onChange={handleInputChange} disabled={!isEditing} className={`w-full px-4 py-3 rounded-lg ${isEditing ? "border border-gray-300" : "bg-gray-50 border-none"}`} /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label><input type="text" name="prenom" value={userData.prenom} onChange={handleInputChange} disabled={!isEditing} className={`w-full px-4 py-3 rounded-lg ${isEditing ? "border border-gray-300" : "bg-gray-50 border-none"}`} /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Email</label><input type="email" name="email" value={userData.email} onChange={handleInputChange} disabled={!isEditing} className={`w-full px-4 py-3 rounded-lg ${isEditing ? "border border-gray-300" : "bg-gray-50 border-none"}`} /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label><div className="flex"><span className="inline-flex items-center px-3 py-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+237</span><input type="tel" name="telephone" value={userData.telephone?.replace('+237 ', '') || ''} onChange={handleInputChange} disabled={!isEditing} className={`flex-1 px-4 py-3 rounded-r-lg ${isEditing ? "border border-gray-300" : "bg-gray-50 border-none"}`} /></div></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Spécialité</label><input type="text" value={userData.specialite} disabled className="w-full px-4 py-3 bg-gray-50 rounded-lg border-none" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Établissement</label><input type="text" value={userData.hopital} disabled className="w-full px-4 py-3 bg-gray-50 rounded-lg border-none" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Matricule</label><input type="text" value={userData.matricule} disabled className="w-full px-4 py-3 bg-gray-50 rounded-lg border-none" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-2">Date embauche</label><input type="text" value={userData.dateEmbauche} disabled className="w-full px-4 py-3 bg-gray-50 rounded-lg border-none" /></div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "securite" && (
            <div className="space-y-8">
              <div><h3 className="text-lg font-semibold text-gray-800 mb-4">Sécurité</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg"><div className="flex justify-between"><div><p className="font-medium text-blue-800">Dernière connexion</p><p className="text-sm text-blue-600">{userData.derniereConnexion}</p></div><i className="fas fa-shield-alt text-blue-500 text-xl"></i></div></div>
                  <div className="p-4 bg-amber-50 rounded-lg"><div className="flex justify-between"><div><p className="font-medium text-amber-800">Sessions actives</p><p className="text-sm text-amber-600">1 appareil</p></div><button className="px-3 py-1 bg-amber-100 text-amber-700 rounded-lg text-sm">Voir</button></div></div>
                </div>
              </div>
              <div><h4 className="font-semibold text-gray-800 mb-4">Changer le mot de passe</h4>
                <button onClick={() => setShowChangePassword(true)} className="flex items-center px-4 py-3 border border-gray-300 text-gray-700 rounded-lg w-full">
                  <i className="fas fa-key mr-3"></i><div className="text-left"><p className="font-medium">Mettre à jour</p></div><i className="fas fa-chevron-right ml-auto"></i>
                </button>
              </div>
              <div className="pt-6 border-t"><button onClick={handleLogout} className="flex items-center px-4 py-3 border border-red-300 text-red-700 rounded-lg w-full">
                <i className="fas fa-sign-out-alt mr-3"></i><div className="text-left"><p className="font-medium">Déconnexion globale</p></div>
              </button></div>
            </div>
          )}

          {activeTab === "activite" && (
            <div><h3 className="text-lg font-semibold text-gray-800 mb-6">Activité récente</h3>
              <div className="space-y-4">
                {activites.length > 0 ? activites.map((a) => (
                  <div key={a.id} className="p-4 border rounded-lg"><div className="flex justify-between"><div><p className="font-medium">{a.action}</p><div className="flex items-center mt-2 text-sm text-gray-500"><i className="far fa-clock mr-2"></i><span>{a.date}</span></div></div></div></div>
                )) : <p className="text-center text-gray-500 py-8">Aucune activité</p>}
              </div>
            </div>
          )}

          {activeTab === "preferences" && (
            <div className="space-y-8">
              <div><h3 className="text-lg font-semibold text-gray-800 mb-4">Notifications</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center"><div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-4"><i className="fas fa-envelope text-blue-600"></i></div><div><p className="font-medium">Email</p><p className="text-sm text-gray-600">Alertes</p></div></div>
                    <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" name="notificationsEmail" checked={userData.notificationsEmail} onChange={handleInputChange} className="sr-only peer" /><div className="w-11 h-6 bg-gray-200 peer-checked:bg-emerald-600 rounded-full peer"></div></label>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center"><div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-4"><i className="fas fa-sms text-green-600"></i></div><div><p className="font-medium">SMS</p><p className="text-sm text-gray-600">Urgences</p></div></div>
                    <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" name="notificationsSMS" checked={userData.notificationsSMS} onChange={handleInputChange} className="sr-only peer" /><div className="w-11 h-6 bg-gray-200 peer-checked:bg-emerald-600 rounded-full peer"></div></label>
                  </div>
                </div>
              </div>
              <div><h3 className="text-lg font-semibold text-gray-800 mb-4">Apparence</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button className={`p-4 border rounded-lg ${userData.theme === 'clair' ? 'border-emerald-500 bg-emerald-50' : ''}`}><i className="fas fa-sun text-2xl mb-2 text-amber-500"></i><span>Clair</span></button>
                  <button className={`p-4 border rounded-lg ${userData.theme === 'sombre' ? 'border-emerald-500 bg-emerald-50' : ''}`}><i className="fas fa-moon text-2xl mb-2 text-indigo-500"></i><span>Sombre</span></button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal Changer mot de passe */}
      {showChangePassword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Changer le mot de passe</h3>
              <button onClick={() => setShowChangePassword(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe actuel</label><input type="password" name="currentPassword" value={passwordData.currentPassword} onChange={handlePasswordChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Nouveau mot de passe</label><input type="password" name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Confirmer</label><input type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={handlePasswordChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg" /></div>
            </div>
            <div className="mt-8 flex space-x-3">
              <button onClick={() => setShowChangePassword(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg">Annuler</button>
              <button onClick={handleChangePassword} className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg">Enregistrer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilUser;