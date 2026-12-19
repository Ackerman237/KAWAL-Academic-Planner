package com.syukron.academicplanner.alarm

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri

/** Memilih dan memutar suara alarm; dipakai AlarmService (alarm asli) dan AlarmActivity (preview). */
object AlarmSound {
  fun systemUri(ctx: Context): Uri =
    RingtoneManager.getActualDefaultRingtoneUri(ctx, RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

  /** Uri suara untuk pilihan tertentu; null bila tidak valid (pemanggil jatuh ke nada alarm HP). */
  fun resolve(ctx: Context, source: String, value: String): Uri? = when (source) {
    "kawal" -> {
      val resId = ctx.resources.getIdentifier("alarm_" + value.replace('-', '_'), "raw", ctx.packageName)
      if (resId != 0) Uri.parse("android.resource://${ctx.packageName}/$resId") else null
    }
    "ringtone", "custom" -> if (value.isNotEmpty()) Uri.parse(value) else null
    else -> null
  }

  private fun createPlayer(ctx: Context, uri: Uri): MediaPlayer = MediaPlayer().apply {
    setAudioAttributes(
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    )
    setDataSource(ctx, uri)
    isLooping = true
    prepare()
    start()
  }

  /**
   * Mulai memutar (berulang). Bila pilihan hilang/rusak, jatuh ke nada alarm bawaan HP.
   * Mengembalikan null bila keduanya gagal.
   */
  fun start(ctx: Context, source: String, value: String): MediaPlayer? {
    resolve(ctx, source, value)?.let { uri ->
      try {
        return createPlayer(ctx, uri)
      } catch (e: Exception) {
        // berkas hilang atau rusak: pakai nada bawaan
      }
    }
    return try {
      createPlayer(ctx, systemUri(ctx))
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
      // sudah berhenti
    }
    player.release()
  }
}
