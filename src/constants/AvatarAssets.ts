// constants/AvatarAssets.ts

export const AVATARS_LIST = [
    { id: 'b_mec', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611734.jpg?w=360' },
    { id: 'b_meuf', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611737.jpg?w=360' },
    { id: 'v_meuf', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611777.jpg?w=360' },
    { id: 'b_meuf1', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611765.jpg?w=360' },
    { id: 'j_meuf', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611743.jpg?w=360' },
    { id: 'v_mec', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611750.jpg?w=360' },
    { id: 'v_mec1', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611728.jpg?w=360' },
    { id: 'v_mec2', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611746.jpg?w=360' },
    { id: 'j_mec', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611762.jpg?w=360' },
    { id: 'v_mec3', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611753.jpg?w=360' },
    { id: 'v_meuf1', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611756.jpg?w=360' },
    { id: 'girl_purple', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg?w=360' },
    { id: 'boy_glasses', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671116.jpg?w=360' },
    { id: 'girl_teal', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671140.jpg?w=360' },
    { id: 'boy_cap', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671122.jpg?w=360' },
    { id: 'girl_buns', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671136.jpg?w=360' },
    { id: 'girl_hijab', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671159.jpg?w=360' },
    { id: 'man_beard', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671165.jpg?w=360' },
    { id: 'wolf', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611771.jpg?w=360' }, // Loup
    { id: 'zebra', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611783.jpg?w=360' }, // Zèbre
    { id: 'hippo', uri: 'https://img.freepik.com/premium-psd/3d-render-avatar-character_23-2150611759.jpg?w=360' }, // Hippo
    { id: 'grandma', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671175.jpg?w=360' },
    { id: 'chauve_sourire', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671157.jpg?w=360'},
    { id: 'meuf_hawai', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671173.jpg?w=360'},
    { id: 'lutin_roux', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611774.jpg?w=360'},
    { id: 'meuf_jaune', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611731.jpg?w=360'},
    { id: 'mec_rose', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611722.jpg?w=360'},
    { id: 'mec_boule', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611719.jpg?w=360'},
    { id: 'meuf_chelou', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611716.jpg?w=360'},
    { id: 'meuf_noire', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611713.jpg?w=360'},
    { id: 'mec_noir', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150611710.jpg?w=360'},
    { id: 'girl_shorthair', uri: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671155.jpg?w=360' }, // Fille cheveux courts
];

export const getAvatarById = (id: string) => {
    return AVATARS_LIST.find(a => a.id === id) || AVATARS_LIST[0];
};