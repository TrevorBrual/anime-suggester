from flask import Flask, request, jsonify
from flask_cors import CORS
from anime_api import search_anime, AnimeApiError

# Initialize Flask app (The Home Route, as shows the form)
app = Flask(__name__)
CORS(app)
# Need to enable CORS to allow React frontend to communicate with Flask backend

@app.route('/recommend', methods=['POST'] )
def recommend():
    # React sends data as JSON, not a Form
    data = request.get_json()

    try:
        results = search_anime(
            genre=data.get('genre', 'Any'),
            vibe=data.get('vibe', 'Any'),
            ratings=data.get('ratings', []),
            page=data.get('page', 1),
        )
    except ValueError as error:
        # React sent a filter we don't know
        return jsonify({"error": str(error)}), 400
    except AnimeApiError as error:
        # The anime API is down or is limiting us
        return jsonify({"error": str(error)}), 502

    # Return the results as JSON (JavaScript Object Notation)
    return jsonify(results)

if __name__ == '__main__':
    app.run(debug=True)
