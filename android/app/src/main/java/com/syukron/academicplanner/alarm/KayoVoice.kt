package com.syukron.academicplanner.alarm

import org.json.JSONArray
import org.json.JSONObject

/** Isi balon dari `alarmVoice.ts`. Alarm lama yang belum membawanya tampil tanpa balon. */
class KayoVoice(json: String, private val seed: Int, private val snoozed: Boolean) {
  private val source = try {
    JSONObject(json)
  } catch (e: Exception) {
    JSONObject()
  }

  private fun list(key: String): List<String> {
    val array: JSONArray = source.optJSONArray(key) ?: return emptyList()
    return List(array.length()) { array.optString(it) }
  }

  private val call = list("call")
  private val fact = list(if (snoozed) "lateFact" else "fact")
  private val go = list("go")
  private val stop = list("stop")
  private val napAsk = list("napAsk")
  private val napYes = list("napYes")
  private val bye = source.optString("bye")

  private fun turn(lines: List<String>, index: Int): String? =
    if (lines.isEmpty()) null else lines[Math.floorMod(index, lines.size)]

  fun text(pose: KayoPose, reaction: Int): String? = when (pose.line) {
    KayoLine.NONE -> null
    KayoLine.CALL -> turn(call, seed + pose.round)
    // Putaran pertama selalu menyebut sisa waktunya.
    KayoLine.FACT -> turn(fact, pose.round)
    KayoLine.GO -> turn(go, seed + pose.round)
    KayoLine.BYE -> bye.ifEmpty { null }
    KayoLine.STOP -> stop.getOrNull(reaction)
    KayoLine.NAP_ASK -> napAsk.getOrNull(reaction)
    KayoLine.NAP_YES -> napYes.getOrNull(reaction)
  }
}
