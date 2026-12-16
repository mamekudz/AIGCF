export function AllowedPage(_value) {
    try {
        const url = new URL(_value);
        if (url.username || url.password) return false;
        if (url.origin === "https://mamekudz.github.io") return ["/Bolo-Orignal-1986/", "/Bolo-Orignal-1986/index.html"].includes(url.pathname);
        return url.protocol === "http:" && url.hostname === "127.0.0.1" && ["/", "/index.html", "/pilot/index.html"].includes(url.pathname);
    } catch { return false; }
}
