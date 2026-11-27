import http from "node:http";
import { readFile } from "node:fs/promises";
import { analyzeImage } from "./gemini.mjs";

const port = Number(process.env.PORT || 3002);
const page = await readFile(
  new URL("./index.html", import.meta.url)
);

//http-palvelin joka vastaanottaa POST-pyynnön /analyze ja kutsuu analyzeImage-funktiota, joka puolestaan kutsuu Google Gemini API:a. Vastauksena palautetaan analyysi JSON-muodossa.
const server = http.createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");

  //lähetetään JSON-vastaus
  function sendJson(status, data) {
    response.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify(data));
  }

    //käsitellään GET- ja POST-pyynnöt
  if (request.method === "GET" && request.url === "/") {
    response.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
    });
    response.end(page);
    return;
  }

  //käsitellään POST-pyyntö /analyze
  if (request.method === "POST" && request.url === "/analyze") {
    // Hyväksytään lähetys vain oman paikallisen sivun kautta.
    const allowedOrigins = [
      `http://127.0.0.1:${port}`,
      `http://localhost:${port}`,
    ];

    // Tarkistetaan että pyyntö tulee sallitusta lähteestä
    if (!allowedOrigins.includes(request.headers.origin)) {
      sendJson(403, { error: "Pyyntö estetty." });
      return;
    }

    // Tarkistetaan että pyyntö sisältää kuvan
    const mimeType = request.headers["content-type"];

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      sendJson(415, { error: "Valitse JPG-, PNG- tai WebP-kuva." });
      return;
    }

    // Luetaan kuvatiedosto ja tarkistetaan sen koko
    try {
      const chunks = [];
      let size = 0;

      for await (const chunk of request) {
        size += chunk.length;

        if (size > 5 * 1024 * 1024) {
          sendJson(413, { error: "Kuvan enimmäiskoko on 5 Mt." });
          return;
        }

        // Lisätään kuvatiedoston osat taulukkoon
        chunks.push(chunk);
      }

      // Jos kuvatiedosto on tyhjä, palautetaan virheilmoitus
      if (size === 0) {
        sendJson(400, { error: "Kuva puuttuu." });
        return;
      }

      // Muodostetaan kuvatiedosto base64-muotoon
      const image = Buffer.concat(chunks);
      const imageBase64 = image.toString("base64");

      // Kutsutaan analyzeImage-funktiota joka puolestaan kutsuu Google Gemini API:a
      const analysis = await analyzeImage(imageBase64, mimeType);

      // Palautetaan analyysi JSON-muodossa
      sendJson(200, { analysis });
    } catch {
      sendJson(502, {
        error: "Analyysi epäonnistui. Tarkista API-asetukset ja käyttökiintiö.",
      });
    }

    return;
  }

  sendJson(404, { error: "Ei löytynyt." });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Palvelin käynnissä: http://127.0.0.1:${port}`);
});