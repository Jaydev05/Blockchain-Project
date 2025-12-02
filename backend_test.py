import requests
import sys
import json
from datetime import datetime

class SupplyChainAPITester:
    def __init__(self, base_url="https://chain-track-local.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.manufacturer_id = None
        self.distributor_id = None
        self.retailer_id = None
        self.product_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.text}")
                except:
                    pass
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_create_users(self):
        """Test creating users for all roles"""
        timestamp = datetime.now().strftime('%H%M%S')
        
        # Create Manufacturer
        success, response = self.run_test(
            "Create Manufacturer",
            "POST",
            "users",
            200,
            data={"name": f"TestManufacturer_{timestamp}", "role": "Manufacturer"}
        )
        if success and 'id' in response:
            self.manufacturer_id = response['id']
            print(f"   Manufacturer ID: {self.manufacturer_id}")
        
        # Create Distributor
        success, response = self.run_test(
            "Create Distributor",
            "POST",
            "users",
            200,
            data={"name": f"TestDistributor_{timestamp}", "role": "Distributor"}
        )
        if success and 'id' in response:
            self.distributor_id = response['id']
            print(f"   Distributor ID: {self.distributor_id}")
        
        # Create Retailer
        success, response = self.run_test(
            "Create Retailer",
            "POST",
            "users",
            200,
            data={"name": f"TestRetailer_{timestamp}", "role": "Retailer"}
        )
        if success and 'id' in response:
            self.retailer_id = response['id']
            print(f"   Retailer ID: {self.retailer_id}")

        return all([self.manufacturer_id, self.distributor_id, self.retailer_id])

    def test_get_users(self):
        """Test getting all users"""
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "users",
            200
        )
        if success:
            print(f"   Found {len(response)} users")
        return success

    def test_create_product(self):
        """Test creating a product"""
        if not self.manufacturer_id:
            print("❌ Cannot create product - no manufacturer ID")
            return False

        success, response = self.run_test(
            "Create Product",
            "POST",
            "products",
            200,
            data={
                "name": "Test Widget",
                "batch": "BATCH001",
                "quantity": 100,
                "manufacturer_id": self.manufacturer_id,
                "manufacturer_name": "TestManufacturer"
            }
        )
        if success and 'id' in response:
            self.product_id = response['id']
            print(f"   Product ID: {self.product_id}")
        return success

    def test_get_products(self):
        """Test getting all products"""
        success, response = self.run_test(
            "Get All Products",
            "GET",
            "products",
            200
        )
        if success:
            print(f"   Found {len(response)} products")
        return success

    def test_get_product_by_id(self):
        """Test getting a specific product"""
        if not self.product_id:
            print("❌ Cannot get product - no product ID")
            return False

        success, response = self.run_test(
            "Get Product by ID",
            "GET",
            f"products/{self.product_id}",
            200
        )
        return success

    def test_get_products_by_user(self):
        """Test getting products by user"""
        if not self.manufacturer_id:
            print("❌ Cannot get user products - no manufacturer ID")
            return False

        success, response = self.run_test(
            "Get Products by User",
            "GET",
            f"products/user/{self.manufacturer_id}",
            200
        )
        if success:
            print(f"   Found {len(response)} products for manufacturer")
        return success

    def test_transfer_to_distributor(self):
        """Test transferring product to distributor"""
        if not all([self.product_id, self.manufacturer_id, self.distributor_id]):
            print("❌ Cannot transfer - missing IDs")
            return False

        success, response = self.run_test(
            "Transfer to Distributor",
            "POST",
            "products/transfer",
            200,
            data={
                "product_id": self.product_id,
                "from_user_id": self.manufacturer_id,
                "to_user_id": self.distributor_id,
                "to_user_name": "TestDistributor",
                "to_user_role": "Distributor"
            }
        )
        return success

    def test_update_status(self):
        """Test updating product status"""
        if not self.product_id:
            print("❌ Cannot update status - no product ID")
            return False

        success, response = self.run_test(
            "Update Product Status",
            "POST",
            "products/update-status",
            200,
            data={
                "product_id": self.product_id,
                "status": "In Transit",
                "updated_by": "TestDistributor"
            }
        )
        return success

    def test_transfer_to_retailer(self):
        """Test transferring product to retailer"""
        if not all([self.product_id, self.distributor_id, self.retailer_id]):
            print("❌ Cannot transfer to retailer - missing IDs")
            return False

        success, response = self.run_test(
            "Transfer to Retailer",
            "POST",
            "products/transfer",
            200,
            data={
                "product_id": self.product_id,
                "from_user_id": self.distributor_id,
                "to_user_id": self.retailer_id,
                "to_user_name": "TestRetailer",
                "to_user_role": "Retailer"
            }
        )
        return success

    def test_mark_available(self):
        """Test marking product as available for sale"""
        if not self.product_id:
            print("❌ Cannot mark available - no product ID")
            return False

        success, response = self.run_test(
            "Mark Available for Sale",
            "POST",
            "products/update-status",
            200,
            data={
                "product_id": self.product_id,
                "status": "Available for Sale",
                "updated_by": "TestRetailer"
            }
        )
        return success

def main():
    print("🚀 Starting Supply Chain Management System API Tests")
    print("=" * 60)
    
    tester = SupplyChainAPITester()
    
    # Test sequence following the complete supply chain flow
    tests = [
        ("Create Users", tester.test_create_users),
        ("Get All Users", tester.test_get_users),
        ("Create Product", tester.test_create_product),
        ("Get All Products", tester.test_get_products),
        ("Get Product by ID", tester.test_get_product_by_id),
        ("Get Products by User", tester.test_get_products_by_user),
        ("Transfer to Distributor", tester.test_transfer_to_distributor),
        ("Update Status", tester.test_update_status),
        ("Transfer to Retailer", tester.test_transfer_to_retailer),
        ("Mark Available for Sale", tester.test_mark_available),
    ]
    
    for test_name, test_func in tests:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print(f"\n{'='*60}")
    print(f"📊 FINAL RESULTS")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"Success rate: {success_rate:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())