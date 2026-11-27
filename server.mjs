import http from "node:http";

const port = Number(process.env.PORT || 3002);


//yksinkertainen http-palvelin joka vastaa kaikille pyyntöille
const server = http.createServer((request, response) => {
  response.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8",
  });

  response.end("AI Color Pilot toimii!");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Palvelin käynnissä: http://127.0.0.1:${port}`);
});