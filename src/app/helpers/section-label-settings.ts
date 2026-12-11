import { Album, SectionLabelSettings } from '../../types';

export const getAlbumSectionLabel = (album: Album): SectionLabelSettings => ({
    position: 'top',
    padding: 0,
    margin: 0,
    borderRadius: 0,
    fontSize: 0.3,
    ...album.sections,
    ...album.settings.sectionLabel,
});
