import { inject, Injectable } from '@angular/core';
import { Album } from '../../types';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

export type AlbumHistoryResult = {
    album: Album | undefined;
    canUndo: boolean;
    canRedo: boolean;
};

@Injectable({
    providedIn: 'root',
})
export class ConfigService {
    http = inject(HttpClient);
    router = inject(Router);

    getAlbums() {
        return this.http.get('http://localhost:3333/albums');
    }

    getAlbumDirectory(albumId: string) {
        return this.http.get(
            `http://localhost:3333/album/directory/${albumId}`,
        );
    }

    getAlbum(albumId: string) {
        return this.http.get(`http://localhost:3333/album/${albumId}`);
    }

    createAlbum(album: Album) {
        return this.http.post('http://localhost:3333/album/create', {
            data: album,
        });
    }

    saveAlbum(album: Album) {
        return this.http.post<AlbumHistoryResult>(
            'http://localhost:3333/album/save',
            { config: album },
        );
    }

    getAlbumHistoryStatus(albumId: string) {
        return this.http.get<AlbumHistoryResult>(
            `http://localhost:3333/album/history/status/${albumId}`,
        );
    }

    undoAlbumHistory(albumId: string) {
        return this.http.post<AlbumHistoryResult>(
            'http://localhost:3333/album/history/undo',
            { albumId },
        );
    }

    redoAlbumHistory(albumId: string) {
        return this.http.post<AlbumHistoryResult>(
            'http://localhost:3333/album/history/redo',
            { albumId },
        );
    }

    pickFolder() {
        return this.http.get<{ path: string }>(
            'http://localhost:3333/pick-folder',
        );
    }
}
