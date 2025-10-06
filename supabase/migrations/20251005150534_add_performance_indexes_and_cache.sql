/*
  # Performance Optimization: Additional Indexes and Caching

  1. New Indexes
    - Add additional indexes on frequently queried columns for better performance
    - Add indexes for snr, insolation_flux, equilibrium_temp on all tables
  
  2. New Tables
    - `query_cache` - stores cached query results for faster repeated queries
    - `aggregation_cache` - stores pre-computed statistics and aggregations
  
  3. Security
    - Enable RLS on new tables
    - Add policies for public access to cache tables
*/

-- Add additional indexes on kepler_objects
CREATE INDEX IF NOT EXISTS idx_koi_snr ON kepler_objects(snr) WHERE snr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_koi_insolation ON kepler_objects(insolation_flux) WHERE insolation_flux IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_koi_eq_temp ON kepler_objects(equilibrium_temp) WHERE equilibrium_temp IS NOT NULL;

-- Add additional indexes on tess_objects
CREATE INDEX IF NOT EXISTS idx_toi_snr ON tess_objects(snr) WHERE snr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_toi_insolation ON tess_objects(insolation_flux) WHERE insolation_flux IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_toi_eq_temp ON tess_objects(equilibrium_temp) WHERE equilibrium_temp IS NOT NULL;

-- Add additional indexes on k2_objects
CREATE INDEX IF NOT EXISTS idx_k2_snr ON k2_objects(snr) WHERE snr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_k2_insolation ON k2_objects(insolation_flux) WHERE insolation_flux IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_k2_eq_temp ON k2_objects(equilibrium_temp) WHERE equilibrium_temp IS NOT NULL;

-- Create query cache table
CREATE TABLE IF NOT EXISTS query_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_hash text UNIQUE NOT NULL,
  query_text text NOT NULL,
  result_data jsonb NOT NULL,
  result_count int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  accessed_at timestamptz DEFAULT now(),
  access_count int DEFAULT 1
);

-- Create indexes on query cache
CREATE INDEX IF NOT EXISTS idx_query_cache_hash ON query_cache(query_hash);
CREATE INDEX IF NOT EXISTS idx_query_cache_accessed ON query_cache(accessed_at);

-- Enable RLS on query_cache
ALTER TABLE query_cache ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read cached queries
CREATE POLICY "Anyone can read query cache"
  ON query_cache FOR SELECT
  USING (true);

-- Allow anyone to insert to query cache
CREATE POLICY "Anyone can insert to query cache"
  ON query_cache FOR INSERT
  WITH CHECK (true);

-- Allow anyone to update query cache
CREATE POLICY "Anyone can update query cache"
  ON query_cache FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create aggregation cache table
CREATE TABLE IF NOT EXISTS aggregation_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key text UNIQUE NOT NULL,
  cache_type text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_valid boolean DEFAULT true
);

-- Create indexes on aggregation cache
CREATE INDEX IF NOT EXISTS idx_aggregation_cache_key ON aggregation_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_aggregation_cache_type ON aggregation_cache(cache_type);

-- Enable RLS on aggregation_cache
ALTER TABLE aggregation_cache ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read aggregation cache
CREATE POLICY "Anyone can read aggregation cache"
  ON aggregation_cache FOR SELECT
  USING (true);

-- Allow anyone to insert to aggregation cache
CREATE POLICY "Anyone can insert to aggregation cache"
  ON aggregation_cache FOR INSERT
  WITH CHECK (true);

-- Allow anyone to update aggregation cache
CREATE POLICY "Anyone can update aggregation cache"
  ON aggregation_cache FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Function to clean old cache entries (keep last 1000 entries)
CREATE OR REPLACE FUNCTION clean_query_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM query_cache
  WHERE id NOT IN (
    SELECT id FROM query_cache
    ORDER BY accessed_at DESC
    LIMIT 1000
  );
END;
$$ LANGUAGE plpgsql;
