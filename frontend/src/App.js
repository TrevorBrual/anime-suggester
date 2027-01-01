import React, {useState} from 'react';
import './App.css';

const API_URL = 'http://127.0.0.1:5000/recommend';
const ratingOptions = ["G", "PG", "PG-13", "R"];

function App() {
  const [genre, setGenre] = useState("Any");
  const [vibe, setVibe] = useState("Any");
  const [selectedRatings, setSelectedRatings] = useState([]);

  const [recommendations, setRecommendations] = useState([]);
  // The filters and page behind the results on screen (null before the first search)
  const [lastSearch, setLastSearch] = useState(null);
  const [total, setTotal] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Funtion to handle checking/unchecking rating checkboxes
  function handleRatingChange(e) {
    const value = e.target.value;
    const isChecked = e.target.checked;
    if (isChecked) {
      setSelectedRatings([...selectedRatings, value]);
    } else {
      setSelectedRatings(selectedRatings.filter((item) => item !== value));
    }
  }

  // Asks the backend for one page. Page 1 replaces the results, later pages add to them.
  async function runSearch(search) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(search),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }

      if (search.page === 1) {
        setRecommendations(data.anime);
      } else {
        // Skip any anime already on screen, in case the rankings moved between pages
        const shownIds = new Set(recommendations.map((anime) => anime.id));
        setRecommendations([...recommendations, ...data.anime.filter((anime) => !shownIds.has(anime.id))]);
      }
      setTotal(data.total);
      setHasNextPage(data.hasNextPage);
      setLastSearch(search);
    } catch {
      setError("Can't reach the backend. Is Flask running?");
    } finally {
      setLoading(false);
    }
  }

  // This function runs when you click the button
  const getRecommendations = () => {
    runSearch({genre: genre, vibe: vibe, ratings: selectedRatings, page: 1});
  };

  // Reuses the last search, so changing a dropdown doesn't mix two sets of results
  const loadMore = () => {
    runSearch({...lastSearch, page: lastSearch.page + 1});
  };

  return ( // Drop down selects for genre and vibe
    <div className = "App" style={{ padding: "20px", fontFamily: "Arial, sans-serif"}}>
      <h1>Anime Suggestor</h1>
      {/*INPUT SECTION*/}
      <div style={{marginBottom: "20px"}}>
        <label htmlFor="genre"><strong>Genre: </strong></label>
        <select id="genre" onChange ={(e) => setGenre(e.target.value)}>
          <option value = "Any">Any</option>
          <option value = "Action">Action</option>
          <option value = "Adventure">Adventure</option>
          <option value = "Comedy">Comedy</option>
          <option value = "Horror">Horror</option>
          <option value = "Romance">Romance</option>
          <option value = "Sports">Sports</option>
          <option value = "Sci-Fi">Sci-Fi</option>
          <option value = "Mystery">Mystery</option>
        </select>
        <label htmlFor="vibe" style={{ marginLeft: "10px"}}><strong>Vibe: </strong></label>
        <select id="vibe" onChange = {(e) => setVibe(e.target.value)}>
          <option value = "Any">Any</option>
          <option value = "Dark">Dark</option>
          <option value = "Emotional">Emotional</option>
          <option value = "Exciting">Exciting</option>
          <option value = "Funny">Funny</option>
        </select>
      <div style={{ display: "inline-block", marginLeft: "10px"}}>

      {/* RATING CHECKBOXES */}
      <div style = {{marginBottom: "20px", padding: "10px", border: "1px solid #ddd"}}>
        <strong>Filter by rating </strong><br/>  

        {ratingOptions.map((rating) => (
          <label key = {rating} style = {{ marginRight: "15px", cursor: "pointer"}}>
            <input 
              type = "checkbox"
              value = {rating}
              onChange = {handleRatingChange}
              />
              {rating}
          </label>
        ))}
      </div>

      <button onClick = {getRecommendations} disabled = {loading} style = {{ padding: "10px 20px" }}>
          Get Anime Recommendations
      </button>
      </div>

      {/* RESULTS SECTION */}
      <div style = {{ marginTop: "30px"}}>
        {lastSearch && (
          <p>{total === 0
            ? "No anime match those filters."
            : `Showing ${recommendations.length} of ${total.toLocaleString()} anime`}</p>
        )}

        {recommendations.map((anime) => (
          <div key = {anime.id} className = "anime-card">
            <img src = {anime.image} alt = "" loading = "lazy" />
            <div>
              <h3>
                <a href = {anime.url} target = "_blank" rel = "noreferrer">{anime.title}</a>
                {" "}<span style = {{ fontSize: "0.8em", color: "#666" }}>({anime.rating})</span>
              </h3>
              <p><em>{anime.genres.join(" • ")}</em></p>
              <p>
                {anime.score ? `★ ${anime.score}` : "Not scored yet"}
                {anime.episodes ? ` • ${anime.episodes} ${anime.episodes === 1 ? "episode" : "episodes"}` : ""}
              </p>
              <p className = "anime-description">{anime.description}</p>
            </div>
          </div>
        ))}

        {error && <p role = "alert" style = {{ color: "#b00020" }}>{error}</p>}
        {loading && <p>Loading...</p>}
        {hasNextPage && !loading && (
          <button onClick = {loadMore} style = {{ padding: "10px 20px", marginTop: "20px" }}>
            Load more
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
export default App;
