import { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import RoleSelection from "./pages/RoleSelection";
import ManufacturerDashboard from "./pages/ManufacturerDashboard";
import DistributorDashboard from "./pages/DistributorDashboard";
import RetailerDashboard from "./pages/RetailerDashboard";
import TrackingPage from "./pages/TrackingPage";
import { Toaster } from "./components/ui/sonner";

function App() {
  const [currentUser, setCurrentUser] = useState(null);

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route 
            path="/" 
            element={<RoleSelection setCurrentUser={setCurrentUser} />} 
          />
          <Route 
            path="/manufacturer" 
            element={
              currentUser?.role === "Manufacturer" ? 
              <ManufacturerDashboard user={currentUser} /> : 
              <Navigate to="/" />
            } 
          />
          <Route 
            path="/distributor" 
            element={
              currentUser?.role === "Distributor" ? 
              <DistributorDashboard user={currentUser} /> : 
              <Navigate to="/" />
            } 
          />
          <Route 
            path="/retailer" 
            element={
              currentUser?.role === "Retailer" ? 
              <RetailerDashboard user={currentUser} /> : 
              <Navigate to="/" />
            } 
          />
          <Route path="/track" element={<TrackingPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;