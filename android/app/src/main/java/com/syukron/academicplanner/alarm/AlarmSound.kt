package com.syukron.academicplanner.alarm

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri

object AlarmSound {
  fun systemUri(ctx: Context): Uri =
    RingtoneManager.getActualDefaultRingtoneUri(ctx, RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

  fun resolve(ctx: Context, source: String, value: String): Uri? = when (source) {
    "kawal" -> {
      // Nama nada versi lama masih bisa tersimpan di HP; arahkan ke nada KAWAL bawaan.
      fun raw(name: String) = ctx.resources.getIdentifier("alarm_" + name.replace('-', '_'), "raw", ctx.packageName)
      val resId = raw(value).takeIf { it != 0 } ?: raw("dering-santai")
      if (resId != 0) Uri.parse("android.resource://${ctx.packageName}/$resId") else null
    }
    "ringtone", "custom" -> if (value.isNotEmpty()) Uri.parse(value) else null
    else -> null
  }

  private fun createPlayer(ctx: Context, uri: Uri, loop: Boolean): MediaPlayer = MediaPlayer().apply {
    setAudioAttributes(
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    )
    setDataSource(ctx, uri)
    isLooping = loop
    prepare()
    start()
  }

  /** `loop` = false untuk contoh: nadanya diputar penuh sekali. */
  fun start(ctx: Context, source: String, value: String, loop: Boolean = true): MediaPlayer? {
    resolve(ctx, source, value)?.let { uri ->
      try {
        return createPlayer(ctx, uri, loop)
      } catch (e: Exception) {
      }
    }
    return try {
      createPlayer(ctx, systemUri(ctx), loop)
    } catch (e: Exception) {
      null
    }
  }

  fun startChosen(ctx: Context): MediaPlayer? =
    start(ctx, AlarmSoundPrefs.source(ctx), AlarmSoundPrefs.value(ctx))

  fun stop(player: MediaPlayer?) {
    if (player == null) return
    try {
      player.stop()
    } catch (e: Exception) {
    }
    player.release()
  }
}
