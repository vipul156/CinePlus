#!/bin/bash

# MongoDB Replica Set Setup Script for Development
# This script helps set up a single-node MongoDB replica set for local development

echo "🔧 MongoDB Replica Set Setup for Development"
echo "=============================================="
echo ""

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo "❌ MongoDB is not installed or not in PATH"
    echo "   Please install MongoDB first: https://www.mongodb.com/docs/manual/installation/"
    exit 1
fi

echo "✅ MongoDB is installed"
echo ""

# Check if MongoDB is running
if pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is already running"
    echo "   Please stop it first: sudo systemctl stop mongod (Linux) or brew services stop mongodb-community (macOS)"
    exit 1
fi

echo "📁 Creating data directory..."
DATA_DIR="./mongodb-data"
mkdir -p "$DATA_DIR"

echo "🚀 Starting MongoDB as a replica set..."
echo "   Data directory: $DATA_DIR"
echo "   Replica set name: rs0"
echo ""

# Start MongoDB in the background
mongod --replSet rs0 --dbpath "$DATA_DIR" --port 27017 --bind_ip localhost &
MONGOD_PID=$!

echo "⏳ Waiting for MongoDB to start..."
sleep 5

# Initialize the replica set
echo "🔧 Initializing replica set..."
mongosh --eval "rs.initiate()" --quiet

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ MongoDB replica set initialized successfully!"
    echo ""
    echo "📝 Connection string:"
    echo "   mongodb://localhost:27017/cineplus?replicaSet=rs0"
    echo ""
    echo "💡 Update your .env file:"
    echo "   DATABASE_URL=\"mongodb://localhost:27017/cineplus?replicaSet=rs0\""
    echo ""
    echo "🛑 To stop MongoDB:"
    echo "   kill $MONGOD_PID"
    echo ""
    echo "📊 To check replica set status:"
    echo "   mongosh --eval 'rs.status()'"
else
    echo ""
    echo "❌ Failed to initialize replica set"
    kill $MONGOD_PID
    exit 1
fi
