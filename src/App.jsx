
import { Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import Navbar from "./components/Navbar";
import Home from "./components/pages/Home";
import Contact from "./components/pages/Contact";
import Apply from "./components/pages/Apply";
import Book from "./components/pages/Book";

export default function App() {
  return (
    <div className="min-h-screen bg-[#EEEEEE]">
      <Navbar />
      <ScrollToTop />

      <div className="page-transition ">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/book" element={<Book />} />
        </Routes>
      </div>
    </div>
  );
}
