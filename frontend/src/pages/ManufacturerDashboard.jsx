import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";
import { Package, Plus, ArrowRight, LogOut, Search } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ManufacturerDashboard = ({ user }) => {
  const [products, setProducts] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [newProduct, setNewProduct] = useState({ name: "", batch: "", quantity: "" });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDistributors, setSelectedDistributors] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
    fetchDistributors();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products/user/${user.id}`);
      setProducts(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchDistributors = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setDistributors(response.data.filter(u => u.role === "Distributor"));
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateProduct = async () => {
    if (!newProduct.name || !newProduct.batch || !newProduct.quantity) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      await axios.post(`${API}/products`, {
        name: newProduct.name,
        batch: newProduct.batch,
        quantity: parseInt(newProduct.quantity),
        manufacturer_id: user.id,
        manufacturer_name: user.name
      });
      
      toast.success("Product created successfully");
      setNewProduct({ name: "", batch: "", quantity: "" });
      setIsDialogOpen(false);
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error("Failed to create product");
    }
  };

  const handleTransfer = async (productId) => {
    const selectedDistributorId = selectedDistributors[productId];
    if (!selectedDistributorId) {
      toast.error("Please select a distributor");
      return;
    }

    const distributor = distributors.find(d => d.id === selectedDistributorId);
    
    try {
      await axios.post(`${API}/products/transfer`, {
        product_id: productId,
        from_user_id: user.id,
        to_user_id: distributor.id,
        to_user_name: distributor.name,
        to_user_role: "Distributor"
      });
      
      toast.success("Product transferred to distributor");
      setSelectedDistributors(prev => {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      });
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
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Manufacturer Dashboard</h1>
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
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-900">My Products</h2>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="create-product-btn">
                <Plus className="w-4 h-4 mr-2" />
                Create Product
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Product</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="product-name">Product Name</Label>
                  <Input
                    id="product-name"
                    data-testid="product-name-input"
                    placeholder="Enter product name"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="batch">Batch Number</Label>
                  <Input
                    id="batch"
                    data-testid="batch-input"
                    placeholder="Enter batch number"
                    value={newProduct.batch}
                    onChange={(e) => setNewProduct({ ...newProduct, batch: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    data-testid="quantity-input"
                    type="number"
                    placeholder="Enter quantity"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                  />
                </div>
                <Button onClick={handleCreateProduct} className="w-full" data-testid="submit-product-btn">
                  Create Product
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          {products.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Package className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600">No products yet. Create your first product!</p>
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
                    </div>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium" data-testid={`status-${product.id}`}>
                      {product.current_status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  {!product.distributor_id && (
                    <div className="space-y-3">
                      <Select 
                        value={selectedDistributors[product.id] || ""} 
                        onValueChange={(value) => setSelectedDistributors(prev => ({ ...prev, [product.id]: value }))}
                      >
                        <SelectTrigger data-testid={`select-distributor-${product.id}`}>
                          <SelectValue placeholder="Select Distributor" />
                        </SelectTrigger>
                        <SelectContent>
                          {distributors.map((dist) => (
                            <SelectItem key={dist.id} value={dist.id}>
                              {dist.name}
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
                        Transfer to Distributor
                      </Button>
                    </div>
                  )}
                  {product.distributor_id && (
                    <div className="text-sm text-slate-600">
                      Transferred to: {product.distributor_name}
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

export default ManufacturerDashboard;