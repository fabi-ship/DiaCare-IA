from flask import Flask, jsonify

# 1. Créer l'app
app = Flask(__name__)

# 2. Ajouter UN SEUL endpoint pour tester
@app.route('/test')
def test():
    return jsonify({"message": "Ça marche !", "status": "OK"})

# 3. Lancer sur un port HAUT (pas de firewall)
if __name__ == '__main__':
    print("=" * 50)
    print("TEST ULTRA SIMPLE - Port 8888")
    print("=" * 50)
    print("\nOuvrez dans votre NAVIGATEUR :")
    print("http://localhost:8888/test")
    print("\nOU avec Python :")
    print('python -c "import urllib.request; print(urllib.request.urlopen(\'http://localhost:8888/test\').read())"')
    print("\n" + "=" * 50)
    app.run(host='127.0.0.1', port=8888, debug=False)