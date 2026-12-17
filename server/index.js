import {resolve} from 'node:path';
import {createWeeklyApi} from './weekly-api.js';
if(!process.env.TIPWARS_DATA_DIR)throw Error('Set TIPWARS_DATA_DIR to a private persistent directory outside the web root');
const server=createWeeklyApi({storeFile:resolve(process.env.TIPWARS_DATA_DIR,'weekly.json')});
server.listen(process.env.PORT||3000,()=>console.log('TIPwars Weekly API ready'));
