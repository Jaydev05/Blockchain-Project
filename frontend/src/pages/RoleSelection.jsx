import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { Package, User } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RoleSelection = ({ setCurrentUser }) => {
  const [name, setName] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const navigate = useNavigate();

  const roles = [
    { value: "Manufacturer", label: "Manufacturer", desc: "Create and manage products" },
    { value: "Distributor", label: "Distributor", desc: "Receive and distribute products" },
    { value: "Retailer", label: "Retailer", desc: "Receive and sell products" }
  ];

  const handleLogin = async () => {
    if (!name || !selectedRole) {
      toast.error("Please enter your name and select a role");
      return;
    }

    try {
      // First check if user already exists
      const usersResponse = await axios.get(`${API}/users`);
      const existingUser = usersResponse.data.find(
        u => u.name.toLowerCase() === name.toLowerCase() && u.role === selectedRole
      );

      let userData;
      if (existingUser) {
        userData = existingUser;
        toast.success(`Welcome back ${name}!`);
      } else {
        // Create new user if doesn't exist
        const response = await axios.post(`${API}/users`, {
          name,
          role: selectedRole
        });
        userData = response.data;
        toast.success(`Welcome ${name}!`);
      }
      
      setCurrentUser(userData);
      
      if (selectedRole === "Manufacturer") {
        navigate("/manufacturer");
      } else if (selectedRole === "Distributor") {
        navigate("/distributor");
      } else {
        navigate("/retailer");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to login");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-xl mb-4">
            <Package className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Supply Chain</h1>
          <p className="text-slate-600">Select your role to continue</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Get Started</CardTitle>
            <CardDescription>Enter your details to access the system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="name"
                  data-testid="name-input"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Select Role</Label>
              <div className="grid gap-2">
                {roles.map((role) => (
                  <button
                    key={role.value}
                    data-testid={`role-${role.value.toLowerCase()}`}
                    onClick={() => setSelectedRole(role.value)}
                    className={`p-4 rounded-lg border-2 transition-all text-left ${
                      selectedRole === role.value
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="font-semibold text-slate-900">{role.label}</div>
                    <div className="text-sm text-slate-600">{role.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <Button 
              data-testid="continue-btn"
              onClick={handleLogin} 
              className="w-full"
            >
              Continue
            </Button>
          </CardContent>
        </Card>

        <div className="text-center mt-6">
          <Button 
            variant="link" 
            onClick={() => navigate("/track")}
            data-testid="track-product-link"
          >
            Track a Product
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;