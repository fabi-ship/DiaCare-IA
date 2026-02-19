-- Initial database setup script
-- Run automatically when PostgreSQL container starts

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create database if not exists (handled by Docker)
-- This script runs after database creation

-- Set timezone
SET timezone = 'Africa/Douala';

-- Create schema if needed
CREATE SCHEMA IF NOT EXISTS diabcare;

-- Set search path
SET search_path TO diabcare, public;

-- Note: Tables are created by Flask-Migrate
-- This file can include reference data or custom functions