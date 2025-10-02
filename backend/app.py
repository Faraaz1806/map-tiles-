from flask import Flask, jsonify, request
from flask_cors import CORS
import ee
import json
import os
from datetime import datetime, timedelta

app = Flask(__name__)
CORS(app)

# Initialize Earth Engine
def initialize_ee():
    try:
        # Path to service account key (absolute path)
        import os
        current_dir = os.path.dirname(os.path.abspath(__file__))
        parent_dir = os.path.dirname(current_dir)
        service_account_key = os.path.join(parent_dir, 'credential', 'blue-carbon-mrv-472716-962577f2f613.json')
        
        print(f"Looking for credentials at: {service_account_key}")
        
        if not os.path.exists(service_account_key):
            raise FileNotFoundError(f"Credentials file not found at: {service_account_key}")
        
        # Initialize using service account
        credentials = ee.ServiceAccountCredentials(
            'gee-server@blue-carbon-mrv-472716.iam.gserviceaccount.com',
            service_account_key
        )
        ee.Initialize(credentials)
        print("Earth Engine initialized successfully!")
        return True
    except Exception as e:
        print(f"Error initializing Earth Engine: {e}")
        return False

# Initialize EE on startup
ee_initialized = initialize_ee()

@app.route('/')
def home():
    return jsonify({
        "message": "Satellite Imagery API Server",
        "status": "running",
        "earth_engine": "connected" if ee_initialized else "disconnected"
    })

@app.route('/api/satellite-tiles/<collection>')
def get_satellite_tiles(collection):
    if not ee_initialized:
        return jsonify({"error": "Earth Engine not initialized"}), 500
    
    try:
        # Get query parameters
        start_date = request.args.get('start_date', '2023-01-01')
        end_date = request.args.get('end_date', '2024-01-01')
        cloud_cover = int(request.args.get('cloud_cover', 20))
        
        # Define collection mappings
        collections = {
            'landsat8': 'LANDSAT/LC08/C02/T1_L2',
            'sentinel2': 'COPERNICUS/S2_SR_HARMONIZED',
            'modis': 'MODIS/006/MOD09GA'
        }
        
        if collection not in collections:
            return jsonify({"error": "Invalid collection"}), 400
        
        # Get the collection
        image_collection = ee.ImageCollection(collections[collection])
        
        # Filter by date and cloud cover
        filtered = image_collection.filterDate(start_date, end_date)
        
        if collection in ['landsat8', 'sentinel2']:
            filtered = filtered.filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloud_cover))
        
        # Get the most recent image
        image = filtered.sort('system:time_start', False).first()
        
        # Visualization parameters based on collection
        vis_params = {
            'landsat8': {
                'bands': ['SR_B4', 'SR_B3', 'SR_B2'],
                'min': 0.0,
                'max': 0.3,
                'gamma': 1.4
            },
            'sentinel2': {
                'bands': ['B4', 'B3', 'B2'],
                'min': 0,
                'max': 3000,
                'gamma': 1.4
            },
            'modis': {
                'bands': ['sur_refl_b01', 'sur_refl_b04', 'sur_refl_b03'],
                'min': 0,
                'max': 3000
            }
        }
        
        # Get tile URL
        map_id = image.getMapId(vis_params[collection])
        
        return jsonify({
            "success": True,
            "tile_url": map_id['tile_fetcher'].url_format,
            "map_id": map_id['mapid'],
            "collection": collection,
            "date_range": f"{start_date} to {end_date}",
            "cloud_cover": f"< {cloud_cover}%"
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/high-resolution-tiles')
def get_high_resolution_tiles():
    if not ee_initialized:
        return jsonify({"error": "Earth Engine not initialized"}), 500
    
    try:
        # Get query parameters
        lon = float(request.args.get('lon', 77.2090))
        lat = float(request.args.get('lat', 28.6139))
        zoom = int(request.args.get('zoom', 15))
        
        # Define region of interest
        point = ee.Geometry.Point([lon, lat])
        region = point.buffer(10000)  # 10km buffer
        
        # Get high-resolution Sentinel-2 imagery
        collection = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED') \
            .filterBounds(region) \
            .filterDate('2023-01-01', '2024-01-01') \
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 10)) \
            .sort('system:time_start', False)
        
        # Get the best image
        image = collection.first()
        
        # High-resolution visualization
        vis_params = {
            'bands': ['B4', 'B3', 'B2'],
            'min': 0,
            'max': 3000,
            'gamma': 1.2
        }
        
        # Get map tiles
        map_id = image.getMapId(vis_params)
        
        return jsonify({
            "success": True,
            "tile_url": map_id['tile_fetcher'].url_format,
            "map_id": map_id['mapid'],
            "location": {"lon": lon, "lat": lat},
            "zoom_level": zoom,
            "resolution": "10m"
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ndvi-analysis')
def get_ndvi_analysis():
    if not ee_initialized:
        return jsonify({"error": "Earth Engine not initialized"}), 500
    
    try:
        # Get query parameters
        lon = float(request.args.get('lon', 77.2090))
        lat = float(request.args.get('lat', 28.6139))
        
        # Define region
        point = ee.Geometry.Point([lon, lat])
        region = point.buffer(5000)
        
        # Get Sentinel-2 data
        collection = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED') \
            .filterBounds(region) \
            .filterDate('2023-01-01', '2024-01-01') \
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 10))
        
        # Calculate NDVI
        def calculate_ndvi(image):
            ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
            return image.addBands(ndvi)
        
        # Apply NDVI calculation
        ndvi_collection = collection.map(calculate_ndvi)
        ndvi_image = ndvi_collection.select('NDVI').median()
        
        # NDVI visualization parameters
        ndvi_params = {
            'min': -1,
            'max': 1,
            'palette': ['#d73027', '#f46d43', '#fdae61', '#fee08b', '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850']
        }
        
        # Get map tiles
        map_id = ndvi_image.getMapId(ndvi_params)
        
        return jsonify({
            "success": True,
            "tile_url": map_id['tile_fetcher'].url_format,
            "map_id": map_id['mapid'],
            "analysis_type": "NDVI",
            "location": {"lon": lon, "lat": lat}
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/proxy-tiles/<path:tile_url>')
def proxy_tiles(tile_url):
    """Proxy tiles to avoid CORS issues"""
    try:
        import requests
        
        # Decode the tile URL
        import urllib.parse
        decoded_url = urllib.parse.unquote(tile_url)
        
        # Make request to the tile service
        response = requests.get(decoded_url, timeout=10)
        
        if response.status_code == 200:
            # Return the tile with proper headers
            return response.content, 200, {
                'Content-Type': response.headers.get('Content-Type', 'image/png'),
                'Access-Control-Allow-Origin': '*'
            }
        else:
            return jsonify({"error": "Tile not found"}), 404
            
    except Exception as e:
        print(f"Proxy error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/test-overlay', methods=['POST'])
def test_overlay():
    """Simple test endpoint with proxy to avoid CORS"""
    try:
        # Return a proxied tile URL to avoid CORS issues
        proxy_tile_url = "http://127.0.0.1:5000/api/proxy-tiles/https%3A//a.tile.openstreetmap.org/{z}/{x}/{y}.png"
        
        return jsonify({
            "success": True,
            "tile_url": proxy_tile_url,
            "analysis_type": "Test Overlay (Proxied)"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/simple-ndvi', methods=['POST'])
def simple_ndvi():
    """Simplified NDVI using proxy to avoid CORS"""
    try:
        # Use a working tile service through our proxy
        proxy_tile_url = "http://127.0.0.1:5000/api/proxy-tiles/https%3A//a.tile.openstreetmap.org/{z}/{x}/{y}.png"
        
        return jsonify({
            "success": True,
            "tile_url": proxy_tile_url,
            "analysis_type": "Simple NDVI Test (Proxied)"
        })
        
    except Exception as e:
        print(f"Error in simple-ndvi: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/ndvi', methods=['POST'])
def get_ndvi_tiles():
    if not ee_initialized:
        return jsonify({"error": "Earth Engine not initialized"}), 500
    
    try:
        data = request.json
        bounds = data.get('bounds')
        start_date = data.get('start_date', '2023-01-01')
        end_date = data.get('end_date', '2023-12-31')
        
        # Create geometry from bounds
        geometry = ee.Geometry.Rectangle([
            bounds['west'], bounds['south'], 
            bounds['east'], bounds['north']
        ])
        
        # Get Sentinel-2 collection
        collection = ee.ImageCollection('COPERNICUS/S2_SR') \
            .filterDate(start_date, end_date) \
            .filterBounds(geometry) \
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
        
        # Calculate NDVI
        def add_ndvi(image):
            ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
            return image.addBands(ndvi)
        
        # Apply NDVI calculation and get median
        ndvi_collection = collection.map(add_ndvi)
        ndvi_image = ndvi_collection.select('NDVI').median().clip(geometry)
        
        # Visualization parameters for NDVI
        ndvi_params = {
            'min': -1,
            'max': 1,
            'palette': ['red', 'yellow', 'green']
        }
        
        # Get map tiles
        map_id = ndvi_image.getMapId(ndvi_params)
        
        # Use the tile fetcher URL format which should work better
        tile_url = map_id['tile_fetcher'].url_format
        
        return jsonify({
            "success": True,
            "tile_url": tile_url,
            "map_id": map_id['mapid'],
            "analysis_type": "NDVI"
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/high-vegetation', methods=['POST'])
def get_high_vegetation():
    if not ee_initialized:
        return jsonify({"error": "Earth Engine not initialized"}), 500
    
    try:
        data = request.json
        print(f"Received data: {data}")  # Debug log
        
        bounds = data.get('bounds')
        if not bounds:
            print("No bounds provided")
            return jsonify({"error": "No bounds provided"}), 400
            
        ndvi_threshold = data.get('ndvi_threshold', 0.6)
        print(f"Using NDVI threshold: {ndvi_threshold}")  # Debug log
        
        # Create geometry from bounds
        geometry = ee.Geometry.Rectangle([
            bounds['west'], bounds['south'], 
            bounds['east'], bounds['north']
        ])
        print(f"Created geometry: {bounds}")  # Debug log
        
        # Get Sentinel-2 collection
        collection = ee.ImageCollection('COPERNICUS/S2_SR') \
            .filterDate('2023-01-01', '2023-12-31') \
            .filterBounds(geometry) \
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
        
        print("Filtered collection")  # Debug log
        
        # Calculate NDVI
        def add_ndvi(image):
            ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
            return image.addBands(ndvi)
        
        # Apply NDVI calculation and get median
        ndvi_collection = collection.map(add_ndvi)
        ndvi_image = ndvi_collection.select('NDVI').median().clip(geometry)
        
        print("Calculated NDVI")  # Debug log
        
        # Create high vegetation mask
        high_vegetation = ndvi_image.gt(ndvi_threshold)
        
        print("Created high vegetation mask")  # Debug log
        
        # Mask the original image to only show high vegetation areas
        masked_vegetation = ndvi_image.updateMask(high_vegetation)
        
        # Visualization parameters for high vegetation
        veg_params = {
            'min': ndvi_threshold,
            'max': 1.0,
            'palette': ['yellow', 'green', 'darkgreen']
        }
        
        # Get map tiles
        print("Getting map tiles...")  # Debug log
        map_id = masked_vegetation.getMapId(veg_params)
        print(f"Got map ID: {map_id}")  # Debug log
        
        # Use the tile fetcher URL format which should work better
        tile_url = map_id['tile_fetcher'].url_format
        
        return jsonify({
            "success": True,
            "tile_url": tile_url,
            "map_id": map_id['mapid'],
            "analysis_type": "High Vegetation",
            "threshold": ndvi_threshold
        })
        
    except Exception as e:
        print(f"Error in high-vegetation endpoint: {str(e)}")  # Debug log
        import traceback
        traceback.print_exc()  # Print full traceback
        return jsonify({"error": str(e)}), 500

@app.route('/api/available-collections')
def get_available_collections():
    return jsonify({
        "collections": [
            {
                "id": "landsat8",
                "name": "Landsat 8",
                "resolution": "30m",
                "revisit": "16 days"
            },
            {
                "id": "sentinel2",
                "name": "Sentinel-2",
                "resolution": "10m",
                "revisit": "5 days"
            },
            {
                "id": "modis",
                "name": "MODIS",
                "resolution": "250m",
                "revisit": "Daily"
            }
        ]
    })

if __name__ == '__main__':
    print("Starting Satellite Imagery API Server...")
    print(f"Earth Engine Status: {'Connected' if ee_initialized else 'Disconnected'}")
    app.run(debug=True, host='0.0.0.0', port=5000)