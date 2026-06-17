import "dotenv/config"
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    downloadMediaMessage
} from "baileys"
import qrcode from "qrcode-terminal"
import {
    Client,
    GatewayIntentBits,
    AttachmentBuilder
} from "discord.js"
import fs from "fs"

let config = JSON.parse(
    fs.readFileSync("./config.json")
)

function saveConfig() {
    fs.writeFileSync(
        "./config.json",
        JSON.stringify(config, null, 4)
    )
}

console.log(`
=====================================
 Integrated Wa Discord Bot
 Made by Alfonsus
=====================================
 Group   : ${config.groups.join(", ")}
 Channel : ${config.channelId}
=====================================
`)
let channel
let reconnecting = false
let sock
let waConnected = false
let groupCache = {}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
})
client.once("clientReady", async () => {
    channel = await client.channels.fetch(config.channelId)
    console.log("Discord siap")
})
client.on("messageCreate", async (message) => {
    if (message.author.bot) return

    if (!message.mentions.has(client.user)) return

 const content = message.content
    .replace(new RegExp(`<@!?${client.user.id}>`), "")
    .trim()
    .toLowerCase()
    if (content.startsWith("setchannel ")) {

        const newChannel = content
            .replace("setchannel ", "")
            .trim()

        config.channelId = newChannel

        saveConfig()

        try {
        channel = await client.channels.fetch(
        config.channelId
            )
        }  
        catch(err){
            await message.reply(
            "Channel Discord tidak ditemukan"
        )
        return
    }
        await message.reply(`
\`\`\`
Channel berhasil diubah

${newChannel}
\`\`\`
`)
        return
    }
if (!sock || !waConnected) {
    await message.reply(`
\`\`\`
WhatsApp belum terhubung
\`\`\`
`)
    return
}
if (content.startsWith("addgroup ")) {

    if (!waConnected) {
        await message.reply(
            "WhatsApp belum terhubung"
        )
        return
    }

    const id = content
        .replace("addgroup ", "")
        .trim()


    // Update cache kalau grup belum ada di cache
    if (!groupCache[id]) {

        try {
            groupCache =
                await sock.groupFetchAllParticipating()
        }
        catch(err) {

            await message.reply(
                "Gagal mengambil daftar grup WA"
            )

            return
        }
    }


    const group = groupCache[id]


    if (!group) {

        await message.reply(
            "Bot tidak tergabung di grup tersebut"
        )

        return
    }


    if (config.groups.includes(id)) {

        await message.reply(
            "Grup sudah aktif"
        )

        return
    }


    config.groups.push(id)

    saveConfig()


    const groupName =
        group.subject || "Unknown"


    await message.reply(`
\`\`\`
Group berhasil ditambahkan

Nama:
${groupName}

ID:
${id}
\`\`\`
`)

    return
}

if (content.startsWith("removegroup ")) {

    const id = content
        .replace("removegroup ", "")
        .trim()


    if(!config.groups.includes(id)){
        await message.reply(
            "Group tidak ditemukan"
        )
        return
    }


    config.groups =
        config.groups.filter(
            g => g !== id
        )

    saveConfig()

    await message.reply(`
\`\`\`
Group berhasil dihapus

${id}
\`\`\`
`)

    return
}
    switch (content) {

        case "status":
    await message.reply(`
\`\`\`
Status : Online
WA     : ${waConnected ? "Connected" : "Disconnected"}
Discord: Connected
\`\`\`
`)
break

case "activegroups":

let infotext = ""

for(const id of config.groups){

    const group = groupCache[id]

    infotext +=
`
${group?.subject || "Unknown"}
${id}

`
}

await message.reply(`
\`\`\`
${infotext || "Tidak ada grup aktif"}
\`\`\`
`)

break
case "groups":

    groupCache =
        await sock.groupFetchAllParticipating()

    let allGroups = ""

    Object.values(groupCache).forEach((group, i) => {

        allGroups +=
`
${i + 1}. ${group.subject}
${group.id}

`
    })


    await message.reply({
        files:[
            {
                attachment: Buffer.from(allGroups),
                name:"all-wa-groups.txt"
            }
        ]
    })

break

        default:
            await message.reply(`
\`\`\`
Integrated WA Discord Bot
Made by Alfonsus

Command:
status
activegroups
groups
addgroup <group_id>
removegroup <group_id>

setchannel <channel_id>
\`\`\`
`)
    }
})
await client.login(process.env.DISCORD_TOKEN)

async function connect() {
    const { state, saveCreds } =
        await useMultiFileAuthState("auth")
sock = makeWASocket({
    auth: state,
    syncFullHistory: false,
    markOnlineOnConnect: false,
    fireInitQueries: false
})
    sock.ev.on("creds.update", saveCreds)

sock.ev.on("connection.update", async (update) => {
    const { connection, qr, lastDisconnect } = update

    if (qr) {
        qrcode.generate(qr, { small: true })
    }

    console.log("Connection:", connection)
    if (connection === "open") {
    console.log("✅ Connected!")
    waConnected = true

    try {
        groupCache =
            await sock.groupFetchAllParticipating()

        console.log(
            `Loaded ${Object.keys(groupCache).length} groups`
        )
    }
    catch (err) {
        console.error(
            "Gagal load group:",
            err.message
        )
        }
    }

    if (connection === "close") {
        waConnected = false
    const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut

    console.log(
    "❌ Closed:",
    lastDisconnect?.error
)

    if (shouldReconnect && !reconnecting) {
    reconnecting = true

    console.log("🔄 Reconnecting...")

    setTimeout(() => {
        reconnecting = false
        connect()
    }, 5000)
}
}
})



sock.ev.on("messages.upsert", async ({ messages }) => {
    try {
        const msg = messages?.[0]
        if (
            !msg?.message ||
            !config.groups.includes(msg.key.remoteJid)
        ) return
        const group =
        groupCache[msg.key.remoteJid]

        const groupName =
        group?.subject || "Unknown"

        const age =
            Date.now() / 1000 -
            Number(msg.messageTimestamp)

        if (age > 30) return
        const sender = msg.pushName || "Unknown"

        let content = null
        let attachment = null

        // TEXT
        const text =
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text

        if (text) {
            content =
`\
\`\`\`
Grup     : ${groupName}
Pengirim : ${sender}
Tipe     : Pesan
\`\`\`

${text}`
        }

        // IMAGE
        else if (msg.message.imageMessage) {
            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: "image.jpg"
            })

            content =
`\
\`\`\`
Grup     : ${groupName}
Pengirim : ${sender}
Tipe     : Gambar
Caption  : ${msg.message.imageMessage.caption || "-"}
\`\`\``
        }

        // DOCUMENT
        else if (msg.message.documentMessage) {
            const fileName =
                msg.message.documentMessage.fileName || "file"

            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: fileName
            })

            content =
`\
\`\`\`
Grup     : ${groupName}
Pengirim : ${sender}
Tipe     : Dokumen
Nama File: ${fileName}
\`\`\``
        }

        // VIDEO
        else if (msg.message.videoMessage) {
            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: "video.mp4"
            })

            content =
`\
\`\`\`
Grup     : ${groupName}
Pengirim : ${sender}
Tipe     : Video
\`\`\``
        }

        if (!content) return
        if (!channel) return
        await channel.send({
            content,
            ...(attachment && { files: [attachment] })
        })

        console.log(
    `[${groupName}] ${sender}`
)

    } catch (err) {
        console.error(err)
    }
})
}
connect()