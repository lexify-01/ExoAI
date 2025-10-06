/*
  # Add INSERT Policies for Data Import

  ## Overview
  Adds INSERT policies to allow data import into exoplanet tables.
  The original migration enabled RLS but only included SELECT policies,
  preventing any inserts from occurring.

  ## Changes
  1. Add INSERT policy for kepler_objects
     - Allows public inserts (for data import from CSV files)
  
  2. Add INSERT policy for tess_objects
     - Allows public inserts (for data import from CSV files)
  
  3. Add INSERT policy for k2_objects
     - Allows public inserts (for data import from CSV files)

  ## Security Notes
  - These policies allow public inserts for initial data loading
  - In production, you may want to restrict this to service role only
  - Data is from NASA Exoplanet Archive (public scientific data)
*/

-- Allow public inserts into kepler_objects (for data import)
CREATE POLICY "Allow public inserts for data import"
  ON kepler_objects FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow public inserts into tess_objects (for data import)
CREATE POLICY "Allow public inserts for data import"
  ON tess_objects FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow public inserts into k2_objects (for data import)
CREATE POLICY "Allow public inserts for data import"
  ON k2_objects FOR INSERT
  TO public
  WITH CHECK (true);

-- Also add UPDATE policies to support upsert operations
CREATE POLICY "Allow public updates for data import"
  ON kepler_objects FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public updates for data import"
  ON tess_objects FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public updates for data import"
  ON k2_objects FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);
