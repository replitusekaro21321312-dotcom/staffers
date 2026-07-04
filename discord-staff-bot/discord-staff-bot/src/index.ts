// Load .env file if present (for local development)
import { readFileSync } from "fs";
try {
  const env = readFileSync(".env", "utf8");
  for (const line of env.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (key && !(key in process.env)) process.env[key] = val;
  }
} catch {
  // No .env file found — use existing environment variables
}

import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

const token = process.env.DISCORD_BOT_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;
const guildId = process.env.DISCORD_GUILD_ID;

if (!token) throw new Error("Missing DISCORD_BOT_TOKEN in .env");
if (!clientId) throw new Error("Missing DISCORD_CLIENT_ID in .env");
if (!guildId) throw new Error("Missing DISCORD_GUILD_ID in .env");

// ── Constants ─────────────────────────────────────────────────────────────────

/** Channel where applications are posted for review */
const APPLICATIONS_CHANNEL_ID = "1522800747014651944";

/** Map button customId → display label */
const BUTTON_ROLES: Record<string, string> = {
  apply_moderator: "Moderator",
  apply_partnership_manager: "Partnership Manager",
  apply_manager: "Manager",
  apply_developer: "Developer",
};

/** Role IDs granted on approval per position (roleKey → role ID list) */
const APPROVAL_ROLES: Record<string, string[]> = {
  moderator: ["1456894990897647648", "1458408744735084679"],
  partnership_manager: ["1456894990897647648", "1482401689695686686"],
  manager: ["1456894990897647648", "1457074376909258986"],
  developer: ["1520056500293337118", "1456894990897647648"],
};

// ── Slash command definition ──────────────────────────────────────────────────

const commands = [
  new SlashCommandBuilder()
    .setName("setupstaff")
    .setDescription("Post the staff applications panel (Admin only)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .toJSON(),
];

// ── Register commands ─────────────────────────────────────────────────────────

async function registerCommands(): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(token!);
  console.log("Registering slash commands...");
  await rest.put(Routes.applicationGuildCommands(clientId!, guildId!), {
    body: commands,
  });
  console.log("Slash commands registered successfully.");
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildReviewRow(userId: string, roleKey: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`app_approve_${userId}_${roleKey}`)
      .setLabel("Application Approved")
      .setStyle(ButtonStyle.Success)
      .setEmoji("✅"),
    new ButtonBuilder()
      .setCustomId(`app_deny_${userId}_${roleKey}`)
      .setLabel("Application Denied")
      .setStyle(ButtonStyle.Danger)
      .setEmoji("❌"),
  );
}

// ── Client ────────────────────────────────────────────────────────────────────

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", () => {
  console.log(`Bot is online as ${client.user?.tag}`);
});

client.on("interactionCreate", async (interaction) => {
  try {
    // ── /setupstaff command ────────────────────────────────────────────────
    if (interaction.isChatInputCommand() && interaction.commandName === "setupstaff") {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({
          content: "⛔ You need **Administrator** permission to use this command.",
          ephemeral: true,
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle("📋 STAFF APPLICATIONS")
        .setDescription(
          "These are **4 staff positions** we need. Please apply if you think that you are good for these positions.\n\n" +
          "⚠️ **Do not** make an application for fun — if you do it then you will get a **warning** or **Server ban**.\n\n" +
          "🛡️ **Moderator** — Helps keep a server safe, friendly, and organized.\n\n" +
          "🤝 **Partnership Manager** — Responsible for building relationships with other Discord servers and helping your community grow through partnerships.\n\n" +
          "📊 **Manager** — Oversees part of the server's operations and helps ensure everything runs smoothly.\n\n" +
          "💻 **Developer** — To create Bots for Discord server and to test the bot."
        )
        .setColor(0x5865f2)
        .setFooter({ text: "Click a button below to apply" })
        .setTimestamp();

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("apply_moderator")
          .setLabel("Moderator")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("apply_partnership_manager")
          .setLabel("Partnership Manager")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId("apply_manager")
          .setLabel("Manager")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("apply_developer")
          .setLabel("Developer")
          .setStyle(ButtonStyle.Secondary),
      );

      await interaction.reply({ embeds: [embed], components: [row] });
      return;
    }

    // ── Application panel buttons → open modal ─────────────────────────────
    if (interaction.isButton() && interaction.customId in BUTTON_ROLES) {
      const role = BUTTON_ROLES[interaction.customId]!;

      const modal = new ModalBuilder()
        .setCustomId(`modal_${interaction.customId}`)
        .setTitle(`${role} Application`);

      const experienceInput = new TextInputBuilder()
        .setCustomId("experience")
        .setLabel("What experience do you have in this?")
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("Describe any relevant experience you have...")
        .setRequired(true)
        .setMinLength(10)
        .setMaxLength(1000);

      const reasonInput = new TextInputBuilder()
        .setCustomId("reason")
        .setLabel("Why do you want to apply for this?")
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("Explain why you want this position...")
        .setRequired(true)
        .setMinLength(10)
        .setMaxLength(1000);

      modal.addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(experienceInput),
        new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput),
      );

      await interaction.showModal(modal);
      return;
    }

    // ── Approve / Deny buttons ─────────────────────────────────────────────
    if (interaction.isButton() && (interaction.customId.startsWith("app_approve_") || interaction.customId.startsWith("app_deny_"))) {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({
          content: "⛔ Only **Administrators** can approve or deny applications.",
          ephemeral: true,
        });
        return;
      }

      const isApprove = interaction.customId.startsWith("app_approve_");
      const withoutPrefix = interaction.customId.replace(/^app_(approve|deny)_/, "");
      const firstUnderscore = withoutPrefix.indexOf("_");
      const applicantId = withoutPrefix.slice(0, firstUnderscore);
      const roleKey = withoutPrefix.slice(firstUnderscore + 1);
      const roleLabel = Object.values(BUTTON_ROLES).find(
        (label) => label.toLowerCase().replace(/ /g, "_") === roleKey
      ) ?? roleKey;

      await interaction.deferUpdate();

      const guild = client.guilds.cache.get(guildId!) ?? await client.guilds.fetch(guildId!);
      let applicantUser;
      try {
        applicantUser = await client.users.fetch(applicantId);
      } catch {
        console.error(`Could not fetch user ${applicantId}`);
      }

      const disabledRow = (approved: boolean) =>
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("noop_approved")
            .setLabel("Application Approved")
            .setStyle(ButtonStyle.Success)
            .setEmoji("✅")
            .setDisabled(true),
          new ButtonBuilder()
            .setCustomId("noop_denied")
            .setLabel("Application Denied")
            .setStyle(ButtonStyle.Danger)
            .setEmoji("❌")
            .setDisabled(true),
        );

      if (isApprove) {
        try {
          const member = await guild.members.fetch(applicantId);
          const roleIds = APPROVAL_ROLES[roleKey] ?? [];
          for (const roleId of roleIds) {
            await member.roles.add(roleId).catch((err) =>
              console.error(`Failed to add role ${roleId}:`, err)
            );
          }
        } catch (err) {
          console.error(`Could not fetch member ${applicantId}:`, err);
        }

        if (applicantUser) {
          try {
            await applicantUser.send({
              embeds: [
                new EmbedBuilder()
                  .setTitle("🎉 Application Approved!")
                  .setDescription(
                    `Congratulations! Your **${roleLabel}** application has been **approved**.\n\n` +
                    `You have been given the appropriate roles. Welcome to the staff team!`
                  )
                  .setColor(0x57f287)
                  .setTimestamp()
                  .setFooter({ text: `Reviewed by ${interaction.user.tag}` }),
              ],
            });
          } catch {
            console.error(`Could not DM ${applicantId} (DMs may be disabled)`);
          }
        }

        const updatedEmbed = EmbedBuilder.from(interaction.message.embeds[0]!)
          .setColor(0x57f287)
          .setFooter({ text: `✅ Approved by ${interaction.user.tag}` });

        await interaction.editReply({ embeds: [updatedEmbed], components: [disabledRow(true)] });
      } else {
        if (applicantUser) {
          try {
            await applicantUser.send({
              embeds: [
                new EmbedBuilder()
                  .setTitle("❌ Application Denied")
                  .setDescription(
                    `Unfortunately, your **${roleLabel}** application has been **denied**.\n\n` +
                    `Don't give up — you can try again in the future!`
                  )
                  .setColor(0xed4245)
                  .setTimestamp()
                  .setFooter({ text: `Reviewed by ${interaction.user.tag}` }),
              ],
            });
          } catch {
            console.error(`Could not DM ${applicantId} (DMs may be disabled)`);
          }
        }

        const updatedEmbed = EmbedBuilder.from(interaction.message.embeds[0]!)
          .setColor(0xed4245)
          .setFooter({ text: `❌ Denied by ${interaction.user.tag}` });

        await interaction.editReply({ embeds: [updatedEmbed], components: [disabledRow(false)] });
      }

      return;
    }

    // ── Modal submissions ──────────────────────────────────────────────────
    if (interaction.isModalSubmit()) {
      const buttonId = interaction.customId.replace(/^modal_/, "");
      const role = BUTTON_ROLES[buttonId];
      if (!role) return;

      await interaction.deferReply({ ephemeral: true });

      const experience = interaction.fields.getTextInputValue("experience");
      const reason = interaction.fields.getTextInputValue("reason");
      const roleKey = buttonId.replace(/^apply_/, "");
      const userId = interaction.user.id;

      const applicationEmbed = new EmbedBuilder()
        .setTitle(`📩 New ${role} Application`)
        .addFields(
          { name: "👤 Applicant", value: `${interaction.user} (${interaction.user.tag})`, inline: true },
          { name: "📌 Position", value: role, inline: true },
          { name: "💼 What experience do you have in this?", value: experience },
          { name: "❓ Why do you want to apply for this?", value: reason },
        )
        .setColor(0xfee75c)
        .setThumbnail(interaction.user.displayAvatarURL())
        .setTimestamp()
        .setFooter({ text: "Pending review" });

      try {
        const appChannel = await client.channels.fetch(APPLICATIONS_CHANNEL_ID);
        if (appChannel && "send" in appChannel) {
          await appChannel.send({ embeds: [applicationEmbed], components: [buildReviewRow(userId, roleKey)] });
        }
      } catch (err) {
        console.error("Failed to post to applications channel:", err);
        await interaction.editReply({ content: "⚠️ Could not post application. Please contact an admin." });
        return;
      }

      await interaction.editReply({ content: `✅ Your **${role}** application has been submitted for review! Good luck!` });
    }
  } catch (err) {
    console.error(`Interaction error [type=${interaction.type}]:`, err);
    try {
      const reply = { content: "❌ Something went wrong. Please try again.", ephemeral: true };
      if ("replied" in interaction && ((interaction as any).replied || (interaction as any).deferred)) {
        await (interaction as any).followUp(reply);
      } else if ("reply" in interaction) {
        await (interaction as any).reply(reply);
      }
    } catch { /* Interaction window expired */ }
  }
});

// ── Start ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  await registerCommands();
  await client.login(token!);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
