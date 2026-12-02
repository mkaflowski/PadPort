package pl.padport.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.text.format.DateUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import org.json.JSONObject;

/**
 * A game in the library. The artwork is shown as it is (no blur, nothing printed on it);
 * the title and actions sit below or beside it on a flat surface.
 * HERO is the "Continue" card for the last played game, TILE a card of the grid:
 * the whole tile starts the game, ⋮ (or a long press) opens the options.
 */
final class GameCard extends LinearLayout {
    enum Style{HERO,TILE}
    final JSONObject game;
    final ImageView picture;
    boolean loading,finished;
    private final TextView placeholder;

    GameCard(Activity activity,JSONObject game,Style style,boolean wide,Runnable play,Runnable options){
        super(activity);this.game=game;
        boolean hero=style==Style.HERO,side=hero&&wide;
        setOrientation(side?HORIZONTAL:VERTICAL);
        int radius=Ui.dp(activity,hero?16:14);
        GradientDrawable plate=Ui.background(Ui.RAISED,radius);plate.setStroke(Math.max(1,Ui.dp(activity,1)),Ui.LINE);
        setBackground(plate);setClipToOutline(true);
        // The ring is a foreground, so it also shows over the artwork.
        if(!hero)setForeground(Ui.focusRing(activity,radius));
        String title=game.optString("title");

        // 16:9 everywhere; beside the text (wide hero) it is the image column that sets the card's height.
        AspectFrame art=new AspectFrame(activity,9f/16f);
        art.setBackgroundColor(Ui.LINE);
        picture=new ImageView(activity);picture.setScaleType(ImageView.ScaleType.CENTER_CROP);
        picture.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        art.addView(picture,new FrameLayout.LayoutParams(-1,-1));
        // Until the artwork loads (or when there is none): the title's first letter.
        placeholder=new TextView(activity);
        placeholder.setText(title.isEmpty()?"?":title.substring(0,title.offsetByCodePoints(0,1)).toUpperCase());
        placeholder.setTextSize(hero?56:40);placeholder.setTextColor(Ui.OUTLINE);placeholder.setTypeface(Ui.mono());
        placeholder.setGravity(Gravity.CENTER);placeholder.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        art.addView(placeholder,new FrameLayout.LayoutParams(-1,-1));
        if(side)addView(art,new LayoutParams(0,-2,.42f));
        else addView(art,new LayoutParams(-1,-2));

        LinearLayout info=Ui.column(activity);
        int pad=Ui.dp(activity,hero?18:12);
        info.setPadding(pad,Ui.dp(activity,hero?14:10),Ui.dp(activity,hero?18:6),Ui.dp(activity,hero?16:10));
        if(side){info.setGravity(Gravity.CENTER_VERTICAL);addView(info,new LayoutParams(0,-1,.58f));}
        else addView(info,new LayoutParams(-1,-2));

        TextView name=Ui.text(activity,title,hero?22:15,Ui.TEXT);name.setTypeface(Ui.medium());name.setPadding(0,0,0,0);
        name.setMaxLines(hero?2:1);name.setEllipsize(TextUtils.TruncateAt.END);

        LinearLayout meta=Ui.row(activity);
        meta.addView(Ui.tag(activity,game.optString("engine"),true));
        if(DualScreenProfile.enabled(game)){
            TextView dual=Ui.tag(activity,activity.getString(R.string.tag_two_screens),false);
            dual.setContentDescription(activity.getString(R.string.dual_screen_badge));
            LayoutParams p=new LayoutParams(-2,-2);p.setMarginStart(Ui.dp(activity,6));meta.addView(dual,p);
        }
        long played=game.optLong("lastPlayed",0);
        if(hero&&played>0){
            long now=System.currentTimeMillis();
            String label=now-played<DateUtils.MINUTE_IN_MILLIS?activity.getString(R.string.last_played_now)
                :activity.getString(R.string.last_played,DateUtils.getRelativeTimeSpanString(played,now,DateUtils.MINUTE_IN_MILLIS));
            TextView last=Ui.text(activity,label,13,Ui.META);last.setPadding(0,0,0,0);
            last.setSingleLine(true);last.setEllipsize(TextUtils.TruncateAt.END);
            LayoutParams p=new LayoutParams(0,-2,1);p.setMarginStart(Ui.dp(activity,8));meta.addView(last,p);
        }

        ImageButton more=Ui.iconButton(activity,R.drawable.ic_more,activity.getString(R.string.game_options,title),options);
        if(hero){
            info.addView(name);
            LayoutParams m=new LayoutParams(-1,-2);m.setMargins(0,Ui.dp(activity,6),0,Ui.dp(activity,14));info.addView(meta,m);
            LinearLayout actions=Ui.row(activity);
            Button launch=Ui.playButton(activity,play);
            launch.setMinWidth(Ui.dp(activity,120));launch.setMinimumWidth(Ui.dp(activity,120));
            actions.addView(launch,new LayoutParams(-2,Ui.dp(activity,44)));
            LayoutParams mp=new LayoutParams(Ui.dp(activity,44),Ui.dp(activity,44));mp.setMarginStart(Ui.dp(activity,8));
            actions.addView(more,mp);
            info.addView(actions);
            setFocusable(false);
        }else{
            // Tile: one focus stop for the controller (the card) plus ⋮.
            LinearLayout line=Ui.row(activity);
            LinearLayout text=Ui.column(activity);
            text.addView(name);
            LayoutParams m=new LayoutParams(-2,-2);m.topMargin=Ui.dp(activity,5);text.addView(meta,m);
            line.addView(text,new LayoutParams(0,-2,1));
            more.setBackground(Ui.surface(activity,0,Ui.dp(activity,10),false));
            line.addView(more,new LayoutParams(Ui.dp(activity,40),Ui.dp(activity,44)));
            info.addView(line);
            setFocusable(true);setClickable(true);
            setContentDescription(activity.getString(R.string.play_game,title));
            setOnClickListener(v->play.run());
            setOnLongClickListener(v->{options.run();return true;});
        }
    }
    boolean visible(){return isAttachedToWindow()&&getGlobalVisibleRect(new Rect());}
    void artwork(Bitmap bitmap){picture.setImageBitmap(bitmap);placeholder.setVisibility(bitmap==null?VISIBLE:INVISIBLE);finished=true;}
    void releaseArtwork(){
        if(picture.getDrawable()!=null){picture.setImageDrawable(null);placeholder.setVisibility(VISIBLE);finished=false;}
    }

    /** Height follows width (ratio = height/width); 0 keeps the size it was given. */
    private static final class AspectFrame extends FrameLayout {
        private final float ratio;
        AspectFrame(Activity activity,float ratio){super(activity);this.ratio=ratio;}
        @Override protected void onMeasure(int widthSpec,int heightSpec){
            if(ratio>0){
                int width=MeasureSpec.getSize(widthSpec);
                heightSpec=MeasureSpec.makeMeasureSpec(Math.round(width*ratio),MeasureSpec.EXACTLY);
            }
            super.onMeasure(widthSpec,heightSpec);
        }
    }
}
