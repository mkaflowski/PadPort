package pl.padport.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.graphics.drawable.StateListDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.util.Locale;

final class Ui {
    // Palette: octet.design "Personalized app" - #f6f6f6 #6d6a6b #5c5a59 #4d4847 #1d1c1d + accent
    // (the theme in res/values/styles.xml uses the same values). The palette's accent
    // #907783 (hue 331, 10 % saturation) is made more intense: ACCENT #D16197 (same hue,
    // 55 %), 4.75:1 on BG, so dark text on it (the focused Play button) stays readable. On CARD
    // it has only 2.5:1, so text uses ACCENT_TEXT (#D16197 + 35 % #f6f6f6: 7.4:1 on BG,
    // 3.9:1 on CARD). MUTED is #f6f6f6 + 35 % #907783 (10.6:1 on BG, 5.6:1 on CARD) -
    // the palette greys are too dark for text on cards (#6d6a6b on #4d4847 = 1.7:1).
    // Flat surfaces: RAISED is one step above BG (cards, dialogs), LINE its hairline edge,
    // META small secondary text (5.6:1 on RAISED). WORDMARK is the banner's dusty mauve.
    static final int BG=0xFF1D1C1D,CARD=0xFF4D4847,SURFACE=0xFF5C5A59,OUTLINE=0xFF6D6A6B,
        TEXT=0xFFF6F6F6,MUTED=0xFFD2CACE,ACCENT=0xFFD16197,ACCENT_TEXT=0xFFDE95B8,
        RAISED=0xFF292728,LINE=0xFF3A3637,META=0xFFA59CA1,WORDMARK=0xFFB08497;
    private static final int[][] STATES={
        {-android.R.attr.state_enabled},{android.R.attr.state_pressed},{android.R.attr.state_focused},
        {android.R.attr.state_selected},{android.R.attr.state_hovered},{}
    };
    static int dp(Activity a,int value) {return Math.round(value*a.getResources().getDisplayMetrics().density);}
    static LinearLayout screen(Activity a) {
        ScrollView scroll=new ScrollView(a);scroll.setFillViewport(true);scroll.setBackgroundColor(BG);
        LinearLayout root=column(a);root.setPadding(dp(a,22),dp(a,16),dp(a,22),dp(a,24));scroll.addView(root);
        // Handle cutouts/status/navigation bars, including edge-to-edge on Android 15.
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;
        });
        a.setContentView(scroll);return root;
    }
    static LinearLayout column(Activity a) {LinearLayout l=new LinearLayout(a);l.setOrientation(LinearLayout.VERTICAL);return l;}
    static LinearLayout row(Activity a) {LinearLayout l=new LinearLayout(a);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
    static View space(Activity a){return new View(a);}
    static LinearLayout dialogContent(Activity a,LinearLayout content) {
        // Match the horizontal inset of the native Material dialog's list items.
        if(content.getChildCount()>0)content.setPadding(dp(a,24),0,dp(a,24),dp(a,8));
        return content;
    }
    static AlertDialog menuDialog(Activity a,String title,String[] items,LinearLayout settings,DialogInterface.OnClickListener action) {
        // One scrolling column: AlertDialog.setItems + setView creates separate panels
        // that compete for height and can leave the checkboxes below the visible area.
        ScrollView scroll=new ScrollView(a);scroll.setFillViewport(false);scroll.setVerticalScrollBarEnabled(true);
        LinearLayout content=column(a);
        scroll.addView(content,new ScrollView.LayoutParams(-1,-2));
        AlertDialog dialog=new AlertDialog.Builder(a).setTitle(title).setView(scroll).create();
        TypedValue selectable=new TypedValue();
        a.getTheme().resolveAttribute(android.R.attr.selectableItemBackground,selectable,true);
        for(int i=0;i<items.length;i++){
            final int index=i;
            TextView row=new TextView(a);row.setText(items[i]);row.setTextSize(17);row.setTextColor(TEXT);
            row.setGravity(Gravity.CENTER_VERTICAL);row.setMinHeight(dp(a,48));
            row.setPadding(dp(a,24),dp(a,12),dp(a,24),dp(a,12));
            row.setFocusable(true);row.setClickable(true);
            if(selectable.resourceId!=0)row.setBackgroundResource(selectable.resourceId);
            row.setOnClickListener(v->{action.onClick(dialog,index);dialog.dismiss();});
            content.addView(row,new LinearLayout.LayoutParams(-1,-2));
        }
        if(settings!=null&&settings.getChildCount()>0){
            View rule=new View(a);rule.setBackgroundColor(LINE);
            LinearLayout.LayoutParams line=new LinearLayout.LayoutParams(-1,Math.max(1,dp(a,1)));line.setMargins(dp(a,24),dp(a,8),dp(a,24),dp(a,8));
            content.addView(rule,line);
            content.addView(dialogContent(a,settings),new LinearLayout.LayoutParams(-1,-2));
        }
        return dialog;
    }
    static TextView text(Activity a,String value,int size,int color) {
        TextView t=new TextView(a);t.setText(value);t.setTextColor(color);t.setTextSize(size);t.setPadding(0,dp(a,6),0,dp(a,8));return t;
    }
    static TextView text(Activity a,int resource,int size,int color){return text(a,a.getString(resource),size,color);}
    static Typeface medium(){return Typeface.create("sans-serif-medium",Typeface.NORMAL);}
    static Typeface mono(){return Typeface.create(Typeface.MONOSPACE,Typeface.BOLD);}
    static TextView title(Activity a,String value) {TextView t=text(a,value,26,TEXT);t.setTypeface(medium());return t;}
    static TextView title(Activity a,int resource){return title(a,a.getString(resource));}
    /** The banner's lettering: squared monospace in the dusty mauve. */
    static TextView wordmark(Activity a) {
        TextView t=text(a,a.getString(R.string.app_name),24,WORDMARK);t.setTypeface(mono());t.setPadding(0,0,0,0);
        t.setIncludeFontPadding(false);return t;
    }
    /** Small spaced-out monospace heading above a group ("CONTINUE", "LIBRARY"). */
    static TextView label(Activity a,int resource) {
        TextView t=text(a,a.getString(resource).toUpperCase(Locale.getDefault()),12,META);
        t.setTypeface(mono());t.setLetterSpacing(.12f);t.setPadding(0,dp(a,18),0,dp(a,8));return t;
    }
    /** Quiet tag on a card: engine, two screens. */
    static TextView tag(Activity a,String value,boolean monospace) {
        TextView t=new TextView(a);t.setText(value);t.setTextSize(11);t.setTextColor(MUTED);t.setSingleLine(true);
        if(monospace)t.setTypeface(mono());
        t.setBackground(background(LINE,dp(a,4)));t.setPadding(dp(a,6),dp(a,1),dp(a,6),dp(a,2));
        return t;
    }
    /** Hairline frame with a strong accent ring while a controller has focus on it. */
    static Drawable surface(Activity a,int fill,int radius,boolean outlined) {
        int[] fills={fill,fill,fill,fill,fill,fill};
        int[] strokes={outlined?LINE:0,ACCENT_TEXT,ACCENT,ACCENT,OUTLINE,outlined?LINE:0};
        int[] widths={1,2,2,2,1,1};
        StateListDrawable states=new StateListDrawable();
        for(int i=0;i<STATES.length;i++){
            GradientDrawable shape=background(fills[i],radius);
            if(strokes[i]!=0)shape.setStroke(dp(a,widths[i]),strokes[i]);
            states.addState(STATES[i],shape);
        }
        return new RippleDrawable(ColorStateList.valueOf((TEXT&0x00ffffff)|0x1f000000),states,background(TEXT,radius));
    }
    /** Drawn above the content (artwork included): the controller focus ring and touch ripple. */
    static Drawable focusRing(Activity a,int radius) {
        StateListDrawable ring=new StateListDrawable();
        GradientDrawable focused=background(0,radius);focused.setStroke(dp(a,3),ACCENT);
        GradientDrawable pressed=background(0,radius);pressed.setStroke(dp(a,2),ACCENT_TEXT);
        ring.addState(new int[]{android.R.attr.state_pressed},pressed);
        ring.addState(new int[]{android.R.attr.state_focused},focused);
        ring.addState(new int[]{android.R.attr.state_selected},focused);
        return new RippleDrawable(ColorStateList.valueOf((TEXT&0x00ffffff)|0x1f000000),ring,background(TEXT,radius));
    }
    static Button button(Activity a,String label,Runnable action) {
        Button b=new Button(a);b.setText(label);b.setAllCaps(false);b.setTextColor(TEXT);b.setTextSize(15);
        b.setTypeface(medium());b.setOnClickListener(v->action.run());
        b.setBackgroundTintList(null);b.setBackground(surface(a,RAISED,dp(a,10),true));b.setStateListAnimator(null);b.setElevation(0);
        b.setMinHeight(dp(a,48));b.setMinimumHeight(dp(a,48));b.setPadding(dp(a,16),dp(a,8),dp(a,16),dp(a,8));
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(0,dp(a,4),0,dp(a,4));b.setLayoutParams(p);
        b.setFocusable(true);
        return b;
    }
    static Button button(Activity a,int resource,Runnable action){return button(a,a.getString(resource),action);}
    /** The one filled action of a screen. */
    static Button primaryButton(Activity a,String label,int icon,Runnable action) {
        Button b=button(a,label,action);
        int[] fills={CARD,ACCENT_TEXT,ACCENT,ACCENT,ACCENT_TEXT,ACCENT};
        StateListDrawable states=new StateListDrawable();
        for(int i=0;i<STATES.length;i++){
            GradientDrawable shape=background(fills[i],dp(a,10));
            if(i==2||i==3)shape.setStroke(dp(a,2),TEXT);
            states.addState(STATES[i],shape);
        }
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33000000),states,background(TEXT,dp(a,10))));
        b.setTextColor(new ColorStateList(new int[][]{{-android.R.attr.state_enabled},{}},new int[]{MUTED,BG}));
        b.setLayoutParams(new LinearLayout.LayoutParams(-2,dp(a,44)));b.setMinHeight(dp(a,44));b.setMinimumHeight(dp(a,44));
        b.setPadding(dp(a,14),0,dp(a,18),0);b.setSingleLine(true);
        if(icon!=0){
            Drawable d=a.getDrawable(icon);int size=dp(a,20);d.setBounds(0,0,size,size);
            b.setCompoundDrawablesRelative(d,null,null,null);b.setCompoundDrawablePadding(dp(a,6));
            b.setCompoundDrawableTintList(b.getTextColors());
        }
        return b;
    }
    static ImageButton iconButton(Activity a,int icon,String description,Runnable action) {
        ImageButton b=new ImageButton(a);b.setImageResource(icon);b.setImageTintList(ColorStateList.valueOf(MUTED));
        b.setContentDescription(description);b.setTooltipText(description);
        b.setBackground(surface(a,0,dp(a,10),true));b.setScaleType(ImageView.ScaleType.CENTER);
        b.setPadding(dp(a,10),dp(a,10),dp(a,10),dp(a,10));b.setFocusable(true);b.setOnClickListener(v->action.run());
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(a,44),dp(a,44)));
        return b;
    }
    /** Wordmark (or a back arrow and a title) on the left, actions on the right. */
    static LinearLayout topBar(Activity a,View start,View... actions) {
        LinearLayout bar=row(a);bar.setPadding(0,dp(a,4),0,dp(a,8));
        bar.addView(start,new LinearLayout.LayoutParams(0,-2,1));
        for(View action:actions){
            LinearLayout.LayoutParams p=action.getLayoutParams() instanceof LinearLayout.LayoutParams l?l:new LinearLayout.LayoutParams(-2,-2);
            p.setMarginStart(dp(a,8));p.topMargin=0;p.bottomMargin=0;bar.addView(action,p);
        }
        return bar;
    }
    static LinearLayout screenTitle(Activity a,int title,Runnable back) {
        LinearLayout start=row(a);
        ImageButton up=iconButton(a,R.drawable.ic_back,a.getString(R.string.back),back);
        start.addView(up);
        TextView t=title(a,title);t.setTextSize(22);t.setPadding(dp(a,12),0,0,0);start.addView(t);
        return start;
    }
    static Button playButton(Activity a,Runnable action) {
        Button b=primaryButton(a,a.getString(R.string.play),R.drawable.ic_play,action);
        b.setGravity(Gravity.CENTER);return b;
    }
    /** Focusable list row: name on the left, current value on the right. */
    static LinearLayout listRow(Activity a,String name,String value,Runnable action) {
        LinearLayout r=row(a);r.setMinimumHeight(dp(a,48));r.setPadding(dp(a,12),dp(a,6),dp(a,12),dp(a,6));
        r.setBackground(surface(a,0,dp(a,8),false));r.setFocusable(true);r.setClickable(true);r.setOnClickListener(v->action.run());
        TextView left=text(a,name,15,TEXT);left.setPadding(0,0,dp(a,12),0);r.addView(left,new LinearLayout.LayoutParams(0,-2,1));
        TextView right=text(a,value,13,META);right.setTypeface(mono());right.setPadding(0,0,0,0);right.setGravity(Gravity.END);
        r.addView(right,new LinearLayout.LayoutParams(-2,-2));
        return r;
    }
    static GradientDrawable background(int color,int radius) {GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(radius);return d;}
    static LinearLayout card(Activity a) {
        LinearLayout c=column(a);c.setPadding(dp(a,16),dp(a,12),dp(a,16),dp(a,14));
        GradientDrawable shape=background(RAISED,dp(a,14));shape.setStroke(Math.max(1,dp(a,1)),LINE);c.setBackground(shape);
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(0,dp(a,6),0,dp(a,6));c.setLayoutParams(p);return c;
    }
}
