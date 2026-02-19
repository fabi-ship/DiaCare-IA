from datetime import datetime, date
from decimal import Decimal
import json

class Helpers:
    
    @staticmethod
    def calculate_age(birth_date):
        """Calculate age from birth date"""
        if not birth_date:
            return None
        
        if isinstance(birth_date, str):
            birth_date = datetime.strptime(birth_date, '%Y-%m-%d').date()
        
        today = date.today()
        age = today.year - birth_date.year
        
        # Adjust if birthday hasn't occurred this year
        if (today.month, today.day) < (birth_date.month, birth_date.day):
            age -= 1
        
        return age
    
    @staticmethod
    def calculate_imc(weight_kg, height_cm):
        """Calculate IMC from weight and height"""
        if not weight_kg or not height_cm or height_cm == 0:
            return None
        
        height_m = float(height_cm) / 100
        imc = float(weight_kg) / (height_m * height_m)
        return Decimal(str(round(imc, 2)))
    
    @staticmethod
    def get_imc_category(imc):
        """Get IMC category"""
        if not imc:
            return None
        
        imc_val = float(imc)
        if imc_val < 18.5:
            return 'maigreur'
        elif imc_val < 25:
            return 'normal'
        elif imc_val < 30:
            return 'surpoids'
        else:
            return 'obesite'
    
    @staticmethod
    def format_date(date_obj, format_str='%d/%m/%Y'):
        """Format date object to string"""
        if not date_obj:
            return None
        
        if isinstance(date_obj, str):
            try:
                date_obj = datetime.strptime(date_obj, '%Y-%m-%d')
            except:
                return date_obj
        
        return date_obj.strftime(format_str)
    
    @staticmethod
    def parse_json(data):
        """Safely parse JSON data"""
        if isinstance(data, dict) or isinstance(data, list):
            return data
        
        if isinstance(data, str):
            try:
                return json.loads(data)
            except:
                return {}
        
        return {}
    
    @staticmethod
    def generate_pagination_metadata(total_items, page, limit):
        """Generate pagination metadata"""
        total_pages = (total_items + limit - 1) // limit
        return {
            'total': total_items,
            'page': page,
            'limit': limit,
            'pages': total_pages,
            'has_next': page < total_pages,
            'has_prev': page > 1
        }