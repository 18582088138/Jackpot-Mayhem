extends Node2D
## The native map workbench reads the same map, difficulty and boss definitions as the web runtime.
var catalog: Dictionary
var map: Dictionary
var elapsed := 0.0
var preview := false
func _ready() -> void:
	catalog = JSON.parse_string(FileAccess.get_file_as_string("res://catalog.json"))
	map = catalog.maps[catalog.active.map]
	DisplayServer.window_set_title("Midway Workbench • Space toggles encounter preview")
func _process(delta: float) -> void:
	if preview:
		elapsed = fmod(elapsed + delta * 8, float(catalog.modes.survival.duration))
		queue_redraw()
func _unhandled_key_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_accept"):
		preview = not preview
		queue_redraw()
func _draw() -> void:
	var font := ThemeDB.fallback_font
	draw_string(font, Vector2(42,45), "CARNIVAL GROUNDS   /   Encounter workbench", HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color.WHEAT)
	var scale_factor := 0.285
	var origin := Vector2(130,79)
	var dimensions := Vector2(float(map.width), float(map.height))
	draw_rect(Rect2(origin, dimensions * scale_factor), Color("#a0b580"))
	for entry: Array in map.landmarks:
		var point := origin + (Vector2(map.spawn[0]+entry[1],map.spawn[1]+entry[2])) * scale_factor
		var is_ride: bool = entry[0] in ["tent","wheel","roulette","ticket"]
		draw_circle(point, 6 if is_ride else 2.5, Color("#c55a44") if is_ride else Color("#456b57"))
		if is_ride:
			draw_string(font,point+Vector2(8,3),entry[0],HORIZONTAL_ALIGNMENT_LEFT,-1,10,Color("#35332d"))
	var spawn := origin + Vector2(map.spawn[0],map.spawn[1]) * scale_factor
	draw_circle(spawn, 5, Color("#ffe08a"))
	var y := 604.0
	draw_string(font, Vector2(42,y), "SPACE    Run / stop preview       %03d s" % int(elapsed), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Color.WHEAT)
	for boss: Dictionary in catalog.modes.survival.bosses:
		var x := 390.0 + float(boss.at)*2.8
		draw_circle(Vector2(x,y-5),5,Color.CORAL if elapsed >= float(boss.at) else Color.DARK_GRAY)
		draw_string(font,Vector2(x-12,y+18),str(boss.at)+"s",HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color.WHEAT)

