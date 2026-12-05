// Run with API writers stopped. No documents are deleted or modified.
import mongoose from 'mongoose';
import {config} from '../config.js';
const name='study_activity_link_unique_v2';
try {
 await mongoose.connect(config.mongodbUri,{dbName:config.mongodbDb,autoIndex:false});
 const db=mongoose.connection.db;
 const existingCollection=await db.listCollections({name:'study_activities'},{nameOnly:true}).hasNext();
 if(!existingCollection)await db.createCollection('study_activities');
 const coll=db.collection('study_activities');
 const duplicates=await coll.aggregate([{$match:{deterministicId:{$type:'string'}}},{$group:{_id:{userId:'$userId',deterministicId:'$deterministicId'},n:{$sum:1}}},{$match:{n:{$gt:1}}},{$limit:1}]).toArray();
 if(duplicates.length)throw new Error('Duplicate linked records found; review manually before migration. No documents changed.');
 const indexes=await coll.indexes();
 // Establish the replacement before dropping the old constraint. If MongoDB refuses,
 // abort without dropping it; resolve in a maintenance window with a backup.
 await coll.createIndex({userId:1,deterministicId:1},{name,unique:true,partialFilterExpression:{deterministicId:{$type:'string'}}});
 for(const index of indexes){if(index.name!==name&&index.unique&&index.sparse&&Object.keys(index.key).length===2&&index.key.userId===1&&index.key.deterministicId===1){await coll.dropIndex(index.name);console.log('Removed legacy index:',index.name);}}
 console.log('Study activity index verified:',name);
} catch(e){console.error(e.message);process.exitCode=1;} finally{await mongoose.disconnect();}
