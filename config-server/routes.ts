import express from 'express';
import {
    saveAlbum,
    getAlbums,
    getAlbum,
    createAlbum,
    getAlbumDirectory,
    pickFolder,
    getHistoryStatus,
    undoAlbumHistory,
    redoAlbumHistory,
} from './config-controller';

const router = express();

router.get(`/albums`, getAlbums);
router.get(`/album/:id`, getAlbum);
router.get(`/album/directory/:id`, getAlbumDirectory);
router.get(`/pick-folder`, pickFolder);
router.post(`/album/save`, saveAlbum);
router.post(`/album/create`, createAlbum);
router.get(`/album/history/status/:albumId`, getHistoryStatus);
router.post(`/album/history/undo`, undoAlbumHistory);
router.post(`/album/history/redo`, redoAlbumHistory);

export default [router];
