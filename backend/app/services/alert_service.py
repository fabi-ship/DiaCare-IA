from app.models.Alertes import Alerte
from app.models.Seuils_Alerte import SeuilAlerte
from app.models.Logs_Systeme import LogSysteme
from app.database import db
from datetime import datetime

class AlertService:
    
    @staticmethod
    def create_alert(patient_id, alert_type, severity, message, 
                    parameter_name=None, current_value=None, threshold_value=None,
                    creator_id=None, parameter_id=None):
        """Create a new alert"""
        alert = Alerte(
            id_patient=patient_id,
            id_parametre=parameter_id,
            id_utilisateur_createur=creator_id,
            type_alerte=alert_type,
            severite=severity,
            message=message,
            parametre_concern=parameter_name,
            valeur_actuelle=current_value,
            valeur_seuil=threshold_value,
            statut='active'
        )
        
        db.session.add(alert)
        db.session.commit()
        
        # Log alert creation
        LogSysteme.log_action(
            user_id=creator_id,
            action_type='creation_alerte',
            entity='alertes',
            entity_id=alert.id_alerte,
            details={'type': alert_type, 'severite': severity},
            status='succes'
        )
        
        return alert
    
    @staticmethod
    def check_parameter_thresholds(parameter_record, user_id=None):
        """Check if parameter exceeds any thresholds and create alerts"""
        alerts_created = []
        
        # Get all active thresholds
        thresholds = SeuilAlerte.query.filter_by(actif=True).all()
        
        for threshold in thresholds:
            # Get the corresponding parameter value
            param_value = None
            if threshold.parametre == 'glycemie_a_jeun':
                param_value = parameter_record.glycemie_a_jeun
            elif threshold.parametre == 'glycemie_post_prandiale':
                param_value = parameter_record.glycemie_post_prandiale
            elif threshold.parametre == 'hba1c':
                param_value = parameter_record.hba1c
            elif threshold.parametre == 'tension_systolique':
                param_value = parameter_record.tension_systolique
            elif threshold.parametre == 'tension_diastolique':
                param_value = parameter_record.tension_diastolique
            
            if param_value is not None:
                result = threshold.check_value(param_value)
                
                if result and result != 'normal':
                    # Determine severity based on result
                    if 'critique' in result:
                        severity = 'critique'
                    else:
                        severity = 'warning'
                    
                    # Create alert message
                    if 'sup' in result:
                        message = f"{threshold.parametre} élevé(e): {param_value} {threshold.unite} (seuil: {threshold.seuil_critique_sup if 'critique' in result else threshold.seuil_warning_sup} {threshold.unite})"
                    else:
                        message = f"{threshold.parametre} bas(se): {param_value} {threshold.unite} (seuil: {threshold.seuil_critique_inf if 'critique' in result else threshold.seuil_warning_inf} {threshold.unite})"
                    
                    # Create the alert
                    alert = AlertService.create_alert(
                        patient_id=parameter_record.id_patient,
                        alert_type='seuil_depasse',
                        severity=severity,
                        message=message,
                        parameter_name=threshold.parametre,
                        current_value=str(param_value),
                        threshold_value=str(threshold.seuil_critique_sup if 'critique' in result and 'sup' in result else 
                                           threshold.seuil_critique_inf if 'critique' in result else 
                                           threshold.seuil_warning_sup if 'sup' in result else 
                                           threshold.seuil_warning_inf),
                        creator_id=user_id,
                        parameter_id=parameter_record.id_parametre
                    )
                    
                    alerts_created.append(alert)
                    
                    # Mark parameter as critical if needed
                    if severity == 'critique':
                        parameter_record.est_critique = True
        
        if alerts_created:
            db.session.commit()
        
        return alerts_created
    
    @staticmethod
    def get_active_alerts(patient_id=None, severity=None, limit=100):
        """Get active alerts with optional filters"""
        query = Alerte.query.filter_by(statut='active')
        
        if patient_id:
            query = query.filter_by(id_patient=patient_id)
        
        if severity:
            query = query.filter_by(severite=severity)
        
        return query.order_by(Alerte.date_creation.desc()).limit(limit).all()
    
    @staticmethod
    def resolve_alert(alert_id, resolver_id, notes=None):
        """Resolve an alert"""
        alert = Alerte.query.get(alert_id)
        if not alert:
            return None, "Alerte non trouvée"
        
        if alert.statut != 'active':
            return None, "Alerte déjà résolue"
        
        alert.resolve(resolver_id, notes)
        db.session.commit()
        
        # Log resolution
        LogSysteme.log_action(
            user_id=resolver_id,
            action_type='resolution_alerte',
            entity='alertes',
            entity_id=alert.id_alerte,
            status='succes'
        )
        
        return alert, None
    
    @staticmethod
    def get_alerts_statistics():
        """Get alerts statistics"""
        total_alerts = Alerte.query.count()
        active_alerts = Alerte.query.filter_by(statut='active').count()
        critical_alerts = Alerte.query.filter_by(statut='active', severite='critique').count()
        
        # Alerts by type
        alerts_by_type = db.session.query(
            Alerte.type_alerte,
            db.func.count(Alerte.id_alerte)
        ).filter_by(statut='active').group_by(Alerte.type_alerte).all()
        
        # Recent alerts (last 7 days)
        week_ago = datetime.utcnow() - datetime.timedelta(days=7)
        recent_alerts = Alerte.query.filter(
            Alerte.date_creation >= week_ago
        ).order_by(Alerte.date_creation.desc()).limit(10).all()
        
        return {
            'total': total_alerts,
            'active': active_alerts,
            'critical': critical_alerts,
            'by_type': dict(alerts_by_type),
            'recent': [alert.to_dict() for alert in recent_alerts]
        }