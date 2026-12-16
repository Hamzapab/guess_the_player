
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import Player from '../models/Player.js';
import { normalize } from '../utils/search.js';
import { players } from './playersList.js';
import User from '../models/User.js';
import images from './player-images.json' with { type: 'json' };



dotenv.config();


const playersWithImages = players.map((p) => ({
  ...p,
  imageUrl: images[p.name as keyof typeof images]?.url ?? 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTklETLgki8IJ12F5O_jXLLl856phsbUtgqBiC0-y3gpw&s=10',
}));

const playersWithSearch = playersWithImages.map(player => ({
  ...player,
  searchName: normalize(player.name)
}));





const importData = async () => {
  try {
    await connectDB();

    // console.log(playersWithSearch.length)
    await Player.deleteMany({});
    await User.deleteMany({});
    // console.log('Data Destroyed...');

    await Player.insertMany(playersWithSearch);
    // console.log('Data Imported!');

    // add dummu users;
    await User.insertMany([
      {
        clerkId: 'user_3I988QpEsRgqMZoQmqGOjFmKUHV',
        email: 'hamzaanes83@gmail.com',
        username: 'anes',
        imageUrl:
          'https://img.clerk.com/eyJ0eXBlIjoicHJveHkiLCJzcmMiOiJodHRwczovL2ltYWdlcy5jbGVyay5kZXYvdXBsb2FkZWQvaW1nXzNKNm1UTDBMcEk1ZnFKMUNYNnR0OTg3bkFURiJ9?width=128',
      },
      {
        clerkId: 'user_3I96fhMsgI2pUbz8x64WZDLqTLD',
        email: 'hamza.bz.codes@gmail.com',
        username: 'hamza',
        imageUrl:
          'https://img.clerk.com/eyJ0eXBlIjoicHJveHkiLCJzcmMiOiJodHRwczovL2ltYWdlcy5jbGVyay5kZXYvdXBsb2FkZWQvaW1nXzNKNm1XY09XZ2dHYm9Bc2RjV2RJaVJsT3BjQSJ9?width=96',
      },
    ]);

    process.exit();
  } catch (error) {
    console.error(`Error: ${error}`);
    process.exit(1);
  }
};

importData();
