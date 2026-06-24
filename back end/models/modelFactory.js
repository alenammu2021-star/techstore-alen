import mongoose from 'mongoose';
import { dbState } from '../config/db.js';
import localDb from './dbFallback.js';

class ModelProxy {
  constructor(name, schemaDefinition, collectionName) {
    this.name = name;
    this.schemaDefinition = schemaDefinition;
    this.collectionName = collectionName;
    this._mongooseModel = null;
  }

  get model() {
    if (!this._mongooseModel) {
      // Build schema with standard options
      const schema = new mongoose.Schema(this.schemaDefinition, { 
        timestamps: true 
      });
      this._mongooseModel = mongoose.model(this.name, schema);
    }
    return this._mongooseModel;
  }

  // Proxy common mongoose methods used in our controllers
  find(query) {
    if (dbState.isOffline) {
      return localDb.find(this.collectionName, query);
    }
    return this.model.find(query);
  }

  findOne(query) {
    if (dbState.isOffline) {
      return localDb.findOne(this.collectionName, query);
    }
    return this.model.findOne(query);
  }

  findById(id) {
    if (dbState.isOffline) {
      return localDb.findById(this.collectionName, id);
    }
    return this.model.findById(id);
  }

  create(data) {
    if (dbState.isOffline) {
      return localDb.create(this.collectionName, data);
    }
    return this.model.create(data);
  }

  findByIdAndUpdate(id, updateData, options) {
    if (dbState.isOffline) {
      // Very basic implementation: locate, update, write
      return localDb.create(this.collectionName, Object.assign({ _id: id }, updateData));
    }
    return this.model.findByIdAndUpdate(id, updateData, options);
  }

  findByIdAndDelete(id) {
    if (dbState.isOffline) {
      return localDb.findByIdAndDelete(this.collectionName, id);
    }
    return this.model.findByIdAndDelete(id);
  }

  countDocuments(query) {
    if (dbState.isOffline) {
      return localDb.countDocuments(this.collectionName, query);
    }
    return this.model.countDocuments(query);
  }
}

export default ModelProxy;
