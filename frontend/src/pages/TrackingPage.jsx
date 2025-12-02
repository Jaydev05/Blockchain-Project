import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { Package, Search, ArrowLeft, CheckCircle2 } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TrackingPage = () => {
  const [searchId, setSearchId] = useState("");
  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async () => {
    if (!searchId.trim()) {
      toast.error("Please enter a product ID");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API}/products/${searchId}`);
      setProduct(response.data);
    } catch (error) {
      console.error(error);
      toast.error("Product not found");
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  const loadAllProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setAllProducts(response.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load products");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Track Product</h1>
          </div>
          <Button variant="outline" onClick={() => navigate("/")} data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-2">
              <Input
                data-testid="search-input"
                placeholder="Enter Product ID"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={loading} data-testid="search-btn">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
            </div>
            <div className="mt-4">
              <Button variant="link" onClick={loadAllProducts} data-testid="view-all-btn">
                View All Products
              </Button>
            </div>
          </CardContent>
        </Card>

        {product && (
          <Card data-testid="product-details">
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>{product.name}</span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium" data-testid="current-status">
                  {product.current_status}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-slate-600">Product ID</div>
                  <div className="font-medium" data-testid="product-id">{product.id}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">Batch Number</div>
                  <div className="font-medium">{product.batch}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">Quantity</div>
                  <div className="font-medium">{product.quantity}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">Manufacturer</div>
                  <div className="font-medium">{product.manufacturer_name}</div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">Ownership History</h3>
                <div className="space-y-3">
                  {product.owner_history.map((owner, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{owner.owner_name}</div>
                        <div className="text-sm text-slate-600">{owner.owner_role}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(owner.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">Status Timeline</h3>
                <div className="space-y-3">
                  {product.status_history.map((status, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        <div className="w-3 h-3 rounded-full bg-green-600"></div>
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{status.status}</div>
                        <div className="text-sm text-slate-600">by {status.updated_by}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(status.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {allProducts.length > 0 && (
          <div className="mt-6 space-y-4">
            <h2 className="text-xl font-bold">All Products</h2>
            {allProducts.map((prod) => (
              <Card key={prod.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setSearchId(prod.id); setProduct(prod); setAllProducts([]); }}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{prod.name}</div>
                      <div className="text-sm text-slate-600">Batch: {prod.batch}</div>
                    </div>
                    <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
                      {prod.current_status}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackingPage;