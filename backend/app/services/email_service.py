"""
Service d'envoi d'emails (optionnel)
À configurer avec les credentials SMTP dans .env
"""

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import Config
import logging

logger = logging.getLogger(__name__)

class EmailService:
    
    @staticmethod
    def send_welcome_email(to_email, user_name, temporary_password=None):
        """Send welcome email to new user"""
        subject = "Bienvenue sur DiabCare"
        
        # Create email content
        if temporary_password:
            body = f"""
            Bonjour {user_name},
            
            Bienvenue sur la plateforme DiabCare !
            
            Vos identifiants de connexion :
            Email: {to_email}
            Mot de passe temporaire: {temporary_password}
            
            Veuillez changer votre mot de passe lors de votre première connexion.
            
            Cordialement,
            L'équipe DiabCare
            """
        else:
            body = f"""
            Bonjour {user_name},
            
            Bienvenue sur la plateforme DiabCare !
            
            Vous pouvez vous connecter avec votre email et le mot de passe que vous avez défini.
            
            Cordialement,
            L'équipe DiabCare
            """
        
        return EmailService._send_email(to_email, subject, body)
    
    @staticmethod
    def send_password_reset_email(to_email, user_name, reset_token):
        """Send password reset email"""
        subject = "Réinitialisation de votre mot de passe DiabCare"
        
        # In production, this would include a link with the reset token
        body = f"""
        Bonjour {user_name},
        
        Vous avez demandé la réinitialisation de votre mot de passe DiabCare.
        
        Token de réinitialisation : {reset_token}
        
        Ce token expirera dans 24 heures.
        
        Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.
        
        Cordialement,
        L'équipe DiabCare
        """
        
        return EmailService._send_email(to_email, subject, body)
    
    @staticmethod
    def send_alert_notification(to_email, user_name, alert_message):
        """Send alert notification email"""
        subject = "Alerte DiabCare - Action requise"
        
        body = f"""
        Bonjour {user_name},
        
        Une alerte nécessitant votre attention a été créée sur DiabCare :
        
        {alert_message}
        
        Veuillez vous connecter à la plateforme pour prendre les mesures nécessaires.
        
        Cordialement,
        L'équipe DiabCare
        """
        
        return EmailService._send_email(to_email, subject, body)
    
    @staticmethod
    def _send_email(to_email, subject, body):
        """Send email using SMTP"""
        # Check if email is configured
        if not Config.MAIL_USERNAME or not Config.MAIL_PASSWORD:
            logger.warning("Email not configured. Skipping email send.")
            return False
        
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = Config.MAIL_USERNAME
            msg['To'] = to_email
            msg['Subject'] = subject
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Connect to SMTP server
            with smtplib.SMTP(Config.MAIL_SERVER, Config.MAIL_PORT) as server:
                if Config.MAIL_USE_TLS:
                    server.starttls()
                
                server.login(Config.MAIL_USERNAME, Config.MAIL_PASSWORD)
                server.send_message(msg)
            
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {str(e)}")
            return False