-- Drop existing table if it exists
DROP TABLE IF EXISTS services;

-- Create enhanced services table
CREATE TABLE services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform VARCHAR(50) NOT NULL,
    service_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    cpu INT DEFAULT 0,
    ram INT DEFAULT 0,
    storage INT DEFAULT 0,
    price_per_hour FLOAT DEFAULT 0,
    price_per_gb FLOAT DEFAULT 0,
    performance_score FLOAT DEFAULT 5.0,
    popularity_score FLOAT DEFAULT 5.0,
    region VARCHAR(50) DEFAULT 'us-east-1',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_category ON services(category);
CREATE INDEX idx_platform ON services(platform);
CREATE INDEX idx_region ON services(region);
