from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: str  # Manufacturer, Distributor, Retailer
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    role: str

class StatusHistory(BaseModel):
    status: str
    timestamp: str
    updated_by: str

class OwnerHistory(BaseModel):
    owner_id: str
    owner_name: str
    owner_role: str
    timestamp: str

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    batch: str
    quantity: int
    manufacturer_id: str
    manufacturer_name: str
    distributor_id: Optional[str] = None
    distributor_name: Optional[str] = None
    retailer_id: Optional[str] = None
    retailer_name: Optional[str] = None
    current_status: str = "Created"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status_history: List[StatusHistory] = []
    owner_history: List[OwnerHistory] = []

class ProductCreate(BaseModel):
    name: str
    batch: str
    quantity: int
    manufacturer_id: str
    manufacturer_name: str

class TransferProduct(BaseModel):
    product_id: str
    from_user_id: str
    to_user_id: str
    to_user_name: str
    to_user_role: str

class UpdateStatus(BaseModel):
    product_id: str
    status: str
    updated_by: str


# User Routes
@api_router.post("/users", response_model=User)
async def create_user(input: UserCreate):
    user_dict = input.model_dump()
    user_obj = User(**user_dict)
    
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    return user_obj

@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return user


# Product Routes
@api_router.post("/products", response_model=Product)
async def create_product(input: ProductCreate):
    product_dict = input.model_dump()
    
    # Initialize history
    timestamp = datetime.now(timezone.utc).isoformat()
    product_dict['status_history'] = [
        {
            "status": "Created",
            "timestamp": timestamp,
            "updated_by": input.manufacturer_name
        }
    ]
    product_dict['owner_history'] = [
        {
            "owner_id": input.manufacturer_id,
            "owner_name": input.manufacturer_name,
            "owner_role": "Manufacturer",
            "timestamp": timestamp
        }
    ]
    
    product_obj = Product(**product_dict)
    
    doc = product_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.products.insert_one(doc)
    return product_obj

@api_router.get("/products", response_model=List[Product])
async def get_products():
    products = await db.products.find({}, {"_id": 0}).to_list(1000)
    
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return products

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if isinstance(product['created_at'], str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return product

@api_router.get("/products/user/{user_id}", response_model=List[Product])
async def get_products_by_user(user_id: str):
    products = await db.products.find(
        {
            "$or": [
                {"manufacturer_id": user_id},
                {"distributor_id": user_id},
                {"retailer_id": user_id}
            ]
        },
        {"_id": 0}
    ).to_list(1000)
    
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return products

@api_router.post("/products/transfer")
async def transfer_product(input: TransferProduct):
    product = await db.products.find_one({"id": input.product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    timestamp = datetime.now(timezone.utc).isoformat()
    
    # Update owner history
    owner_history = product.get('owner_history', [])
    owner_history.append({
        "owner_id": input.to_user_id,
        "owner_name": input.to_user_name,
        "owner_role": input.to_user_role,
        "timestamp": timestamp
    })
    
    # Update status history
    status_history = product.get('status_history', [])
    if input.to_user_role == "Distributor":
        new_status = "Transferred to Distributor"
        update_fields = {
            "distributor_id": input.to_user_id,
            "distributor_name": input.to_user_name,
            "current_status": new_status
        }
    else:  # Retailer
        new_status = "Transferred to Retailer"
        update_fields = {
            "retailer_id": input.to_user_id,
            "retailer_name": input.to_user_name,
            "current_status": new_status
        }
    
    status_history.append({
        "status": new_status,
        "timestamp": timestamp,
        "updated_by": input.to_user_name
    })
    
    update_fields['status_history'] = status_history
    update_fields['owner_history'] = owner_history
    
    await db.products.update_one(
        {"id": input.product_id},
        {"$set": update_fields}
    )
    
    return {"message": "Product transferred successfully"}

@api_router.post("/products/update-status")
async def update_product_status(input: UpdateStatus):
    product = await db.products.find_one({"id": input.product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    timestamp = datetime.now(timezone.utc).isoformat()
    
    status_history = product.get('status_history', [])
    status_history.append({
        "status": input.status,
        "timestamp": timestamp,
        "updated_by": input.updated_by
    })
    
    await db.products.update_one(
        {"id": input.product_id},
        {"$set": {
            "current_status": input.status,
            "status_history": status_history
        }}
    )
    
    return {"message": "Status updated successfully"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()