import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";
import { Package, ArrowRight, LogOut, Search } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DistributorDashboard = ({ user }) => {
  const [products, setProducts] = useState([]);
  const [retailers, setRetailers] = useState([]);
  const [selectedRetailers, setSelectedRetailers] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
    fetchRetailers();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products/user/${user.id}`);
      setProducts(response.data.filter(p => p.distributor_id === user.id));
    } catch (error) {
      console.error(error);
    }
  };

  const fetchRetailers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setRetailers(response.data.filter(u => u.role === "Retailer"));
    } catch (error) {
      console.error(error);
    }
  };

  const handleUpdateStatus = async (productId, status) => {
    try {
      await axios.post(`${API}/products/update-status`, {
        product_id: productId,
        status: status,
        updated_by: user.name
      });
      
      toast.success("Status updated successfully");
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update status");
    }
  };

  const handleTransfer = async (productId) => {
    if (!selectedRetailer) {
      toast.error("Please select a retailer");
      return;
    }

    const retailer = retailers.find(r => r.id === selectedRetailer);
    
    try {
      await axios.post(`${API}/products/transfer`, {
        product_id: productId,
        from_user_id: user.id,
        to_user_id: retailer.id,
        to_user_name: retailer.name,
        to_user_role: "Retailer"
      });
      
      toast.success("Product transferred to retailer");
      setSelectedRetailer("");
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error("Failed to transfer product");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Distributor Dashboard</h1>
              <p className="text-sm text-slate-600">{user.name}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/track")} data-testid="track-btn">
              <Search className="w-4 h-4 mr-2" />
              Track Product
            </Button>
            <Button variant="outline" onClick={() => navigate("/")} data-testid="logout-btn">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Received Products</h2>

        <div className="grid gap-4">
          {products.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Package className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600">No products received yet</p>
              </CardContent>
            </Card>
          ) : (
            products.map((product) => (
              <Card key={product.id} data-testid={`product-${product.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>{product.name}</CardTitle>
                      <div className="text-sm text-slate-600 mt-1">
                        Batch: {product.batch} | Quantity: {product.quantity}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        From: {product.manufacturer_name}
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium" data-testid={`status-${product.id}`}>
                      {product.current_status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  {!product.retailer_id && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => handleUpdateStatus(product.id, "In Transit")}
                          data-testid={`status-transit-${product.id}`}
                        >
                          Mark In Transit
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleUpdateStatus(product.id, "Stored")}
                          data-testid={`status-stored-${product.id}`}
                        >
                          Mark Stored
                        </Button>
                      </div>
                      <Select value={selectedRetailer} onValueChange={setSelectedRetailer}>
                        <SelectTrigger data-testid={`select-retailer-${product.id}`}>
                          <SelectValue placeholder="Select Retailer" />
                        </SelectTrigger>
                        <SelectContent>
                          {retailers.map((ret) => (
                            <SelectItem key={ret.id} value={ret.id}>
                              {ret.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        onClick={() => handleTransfer(product.id)} 
                        className="w-full"
                        data-testid={`transfer-btn-${product.id}`}
                      >
                        <ArrowRight className="w-4 h-4 mr-2" />
                        Transfer to Retailer
                      </Button>
                    </div>
                  )}
                  {product.retailer_id && (
                    <div className="text-sm text-slate-600">
                      Transferred to: {product.retailer_name}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default DistributorDashboard;