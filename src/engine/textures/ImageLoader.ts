export class ImageLoader {
	load(src: string): Promise<HTMLImageElement> {
		return new Promise((res, rej) => {
			let img = new Image(1, 1);
			img.onload = (e) => {
				img.width = img.naturalWidth;
				img.height = img.naturalHeight;
				img.onload = null;
				img.onerror = null;
				res(img);
			}
			img.onerror = (e) => {
				img.onload = null;
				img.onerror = null;
				rej(`Image load failed: "${src}"`)
			}
			img.src = src;
		})
	}
}