/** Alamat lengkap untuk berkas di folder public, aman dipakai di variabel CSS. */
export const assetUrl = (path) => new URL(path, document.baseURI).href;
