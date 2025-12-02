import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { Package, CheckCircle, LogOut, Search } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RetailerDashboard = ({ user }) => {
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products/user/${user.id}`);
      setProducts(response.data.filter(p => p.retailer_id === user.id));
    } catch (error) {
      console.error(error);
    }
  };

  const handleMarkAvailable = async (productId) => {
    try {
      await axios.post(`${API}/products/update-status`, {
        product_id: productId,
        status: "Available for Sale",
        updated_by: user.name
      });
      
      toast.success("Product marked as available");
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update status");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Retailer Dashboard</h1>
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
                        From: {product.distributor_name}
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium" data-testid={`status-${product.id}`}>
                      {product.current_status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  {product.current_status !== "Available for Sale" ? (
                    <Button 
                      onClick={() => handleMarkAvailable(product.id)} 
                      className="w-full"
                      data-testid={`mark-available-${product.id}`}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Mark as Available for Sale
                    </Button>
                  ) : (
                    <div className="text-sm text-green-600 font-medium">
                      ✓ Product is available for sale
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

export default RetailerDashboard;