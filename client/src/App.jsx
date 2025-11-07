import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// CSS
import "./App.css";

// Components
import Navbar from "./components/Navbar";

// Pages
import Video from "./page/Video";

function Home() {
  return (
    <div className="app-container">
      <div>
        <h1>What is UseCV?</h1>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/video" element={<Video />} />
      </Routes>
    </Router>
  );
}

export default App;